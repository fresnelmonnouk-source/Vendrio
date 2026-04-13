import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, Modal, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { CameraView, useCameraPermissions } from 'expo-camera/next';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withRepeat, withTiming, Easing, FadeIn, FadeOut } from 'react-native-reanimated';
import { useCopilotStore } from '../../stores/copilotStore';
import { transcribeAudio, translateText, synthesizeSpeech, translateImageOCR } from '../../services/googleCloud';

const AVAILABLE_LANGUAGES = [
  { code: 'fr', name: 'Français' },
  { code: 'ja', name: 'Japonais' },
  { code: 'en', name: 'Anglais' },
  { code: 'es', name: 'Espagnol' },
  { code: 'it', name: 'Italien' },
  { code: 'de', name: 'Allemand' },
  { code: 'pt', name: 'Portugais' },
  { code: 'zh', name: 'Chinois' },
  { code: 'ko', name: 'Coréen' },
  { code: 'ru', name: 'Russe' },
  { code: 'ar', name: 'Arabe' }
];

const getLangName = (code: string) => {
  const lang = AVAILABLE_LANGUAGES.find(l => l.code === code);
  return lang ? lang.name : code.toUpperCase();
};

export default function CopilotScreen() {
  const { 
    isListening, isProcessing, isSpeaking,
    sourceText, translatedText, targetLanguage, sourceLanguage, copilotMode,
    startListening, stopListening, setProcessing,
    setTranslationResult, addToHistory, history, clearHistory,
    setSourceLanguage, setTargetLanguage, setCopilotMode,
    botName
  } = useCopilotStore();

  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [langSelectionType, setLangSelectionType] = useState<'source' | 'target'>('source');
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);
  const [isScanning, setIsScanning] = useState(false);

  // Animation values
  const pulseAnim = useSharedValue(1);

  useEffect(() => {
    if (isListening) {
      pulseAnim.value = withRepeat(
        withTiming(1.2, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      pulseAnim.value = withTiming(1, { duration: 300 });
    }
  }, [isListening]);

  // Cleanup for audio recording
  useEffect(() => {
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync().catch(err => console.log('Cleanup recording error:', err));
      }
    };
  }, [recording]);

  const animatedMicStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseAnim.value }],
  }));

  async function handleStartRecording() {
    if (recording) {
      try {
        await recording.stopAndUnloadAsync();
        setRecording(null);
      } catch (e) {}
    }

    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status === 'granted') {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
        
        const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
        setRecording(recording);
        startListening();
      } else {
        alert("Permission de microphone refusée");
      }
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  }

  async function handleStopRecording() {
    if (!recording) return;
    
    stopListening();
    setProcessing(true);
    
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      
      if (uri) {
        // Mock process:
        // 1. Transcribe (Speech To Text)
        const transcribed = await transcribeAudio(uri);
        // 2. Translate
        const translated = await translateText(transcribed, targetLanguage);
        
        setTranslationResult(transcribed, translated);
        
        // 3. Save History
        addToHistory({
          userId: 'local-user',
          sourceText: transcribed,
          translatedText: translated,
          sourceLanguage: sourceLanguage || 'fr',
          targetLanguage,
          type: 'voice'
        });
      }

    } catch (err) {
      console.error('Failed to stop recording', err);
      setProcessing(false);
    }
  }

  async function handleTakePicture() {
    if (!cameraRef.current) return;
    if (!cameraPermission?.granted) {
      const { granted } = await requestCameraPermission();
      if (!granted) return;
    }

    setIsScanning(true);
    setTranslationResult('', ''); // Clear previous

    try {
      // 1. Take Picture
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.5, base64: false });
      
      // 2. Mock OCR Translate
      const result = await translateImageOCR(photo.uri, targetLanguage);
      
      setTranslationResult(result.source, result.translated);
      
      // 3. Save History
      addToHistory({
        userId: 'local-user',
        sourceText: result.source,
        translatedText: result.translated,
        sourceLanguage: sourceLanguage || 'fr',
        targetLanguage,
        type: 'camera'
      });
    } catch (error) {
      console.error("Camera capture error:", error);
    } finally {
      setIsScanning(false);
    }
  }

  async function playTranslation() {
    if (!translatedText) return;
    try {
      const audioUrl = await synthesizeSpeech(translatedText, targetLanguage);
      if (audioUrl) {
        const { sound } = await Audio.Sound.createAsync({ uri: audioUrl });
        await sound.playAsync();
      }
    } catch (err) {
      console.error("Failed to play TTS", err);
    }
  }

  const openLangModal = (type: 'source' | 'target') => {
    setLangSelectionType(type);
    setLangModalVisible(true);
  };

  const selectLanguage = (code: string) => {
    if (langSelectionType === 'source') setSourceLanguage(code);
    else setTargetLanguage(code);
    setLangModalVisible(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-[#1A0533]">
      <View className="px-6 pt-6 pb-2 flex-row justify-between items-center">
        <TouchableOpacity onPress={() => {}} className="w-10 h-10 bg-white/10 rounded-full items-center justify-center">
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-white font-bold text-lg tracking-wider">{botName} COPILOT</Text>
        <TouchableOpacity 
          className="w-10 h-10 bg-white/10 rounded-full items-center justify-center"
          onPress={() => setHistoryModalVisible(true)}
        >
          <Ionicons name="time-outline" size={20} color="white" />
        </TouchableOpacity>
      </View>

      <View className="flex-row mx-6 mt-6 bg-white/5 rounded-full p-1 border border-white/10">
        <TouchableOpacity 
          className={`flex-1 py-2.5 rounded-full items-center ${copilotMode === 'voice' ? 'bg-[#7C3AED] shadow-lg' : ''}`}
          onPress={() => setCopilotMode('voice')}
        >
          <Text className={`font-bold text-xs tracking-wider ${copilotMode === 'voice' ? 'text-white' : 'text-gray-400'}`}>VOIX</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          className={`flex-1 py-2.5 rounded-full items-center ${copilotMode === 'camera' ? 'bg-[#7C3AED] shadow-lg' : ''}`}
          onPress={() => setCopilotMode('camera')}
        >
          <Text className={`font-bold text-xs tracking-wider ${copilotMode === 'camera' ? 'text-white' : 'text-gray-400'}`}>CAMÉRA</Text>
        </TouchableOpacity>
      </View>

      <View className="px-6 mt-6 flex-row justify-center items-center">
        <TouchableOpacity 
          className="bg-white/10 px-5 py-2 rounded-full border border-white/5"
          onPress={() => openLangModal('source')}
        >
          <Text className="text-white font-semibold">{getLangName(sourceLanguage)}</Text>
        </TouchableOpacity>
        <View className="mx-4">
          <Ionicons name="swap-horizontal" size={20} color="#FF6B35" />
        </View>
        <TouchableOpacity 
          className="bg-white/10 px-5 py-2 rounded-full border border-white/5"
          onPress={() => openLangModal('target')}
        >
          <Text className="text-white font-semibold">{getLangName(targetLanguage)}</Text>
        </TouchableOpacity>
      </View>

      {copilotMode === 'voice' ? (
        <>
          <ScrollView className="flex-1 px-6 mt-6">
            {(!sourceText && !isListening && !isProcessing) && (
              <View className="flex-1 justify-center items-center mt-32">
                <Ionicons name="mic-circle" size={100} color="rgba(255,255,255,0.1)" />
                <Text className="text-gray-400 text-center text-lg mt-6 font-medium">Maintenez le bouton enfoncé pour parler à {botName}</Text>
              </View>
            )}

            {(isListening && !sourceText) && (
              <View className="flex-1 justify-center items-center mt-32">
                <Text className="text-primary text-2xl font-bold italic">Je vous écoute...</Text>
              </View>
            )}

            {!!sourceText ? (
              <View className="mb-8">
                <Text className="text-gray-400 text-xs font-bold tracking-widest mb-3 uppercase">VOUS DITES</Text>
                <Text className="text-white text-3xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
                  "{String(sourceText)}"
                </Text>
              </View>
            ) : null}

            {isProcessing && (
              <View className="flex-row items-center mt-10">
                <View className="w-4 h-4 rounded-full bg-primary mr-3" />
                <Text className="text-gray-300 font-bold text-lg">{botName} traduit votre phrase...</Text>
              </View>
            )}

            {!!translatedText ? (
              <View className="mt-8 border-t border-white/10 pt-8 flex-1 pb-10">
                <View className="flex-row items-center justify-between mb-4">
                  <Text className="text-[#7C3AED] text-xs font-bold tracking-widest uppercase">traduction ({String(targetLanguage)})</Text>
                  <TouchableOpacity className="bg-white/10 p-3 rounded-full" onPress={playTranslation}>
                    <Ionicons name="volume-high" size={20} color="white" />
                  </TouchableOpacity>
                </View>
                <Text className="text-white text-4xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
                  {String(translatedText)}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          <View className="px-6 pb-12 pt-4 items-center">
            <Animated.View style={animatedMicStyle}>
              <TouchableOpacity 
                onPressIn={handleStartRecording}
                onPressOut={handleStopRecording}
                activeOpacity={0.9}
                className={`w-28 h-28 rounded-full items-center justify-center shadow-2xl ${
                  isListening ? 'bg-primary' : 'bg-[#7C3AED]'
                }`}
              >
                <Ionicons name="mic" size={48} color="white" />
              </TouchableOpacity>
            </Animated.View>
            
            <Text className={`mt-6 font-bold tracking-widest uppercase text-xs ${isListening ? 'text-primary' : 'text-gray-400'}`}>
              {isListening ? 'Enregistrement...' : 'Maintenir pour parler'}
            </Text>
          </View>
        </>
      ) : (
        <View className="flex-1 px-6 mt-6 pb-12">
          <View className="flex-1 justify-center items-center mt-32">
            <Ionicons name="camera-outline" size={100} color="rgba(255,255,255,0.1)" />
            <Text className="text-gray-400 text-center text-lg mt-6 font-medium">Bascule vers l'objectif {String(botName)}...</Text>
          </View>
        </View>
      )}

      )}

      {/* Camera Mode Overlay - Absolute positioning instead of Modal to preserve context */}
      {copilotMode === 'camera' && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'black', zIndex: 1000 }}>
          <SafeAreaView className="flex-1 bg-black">
            <View className="px-6 py-4 flex-row justify-between items-center bg-black">
              <TouchableOpacity 
                onPress={() => setCopilotMode('voice')} 
                className="w-10 h-10 bg-white/10 rounded-full items-center justify-center"
              >
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
              <Text className="text-white font-bold text-lg tracking-wider">LENS {String(botName)}</Text>
              <View className="w-10" />
            </View>

            <View className="flex-1 px-4 pb-6">
              {!cameraPermission?.granted ? (
                <View className="flex-1 justify-center items-center">
                  <Text className="text-white mb-4 text-center">TravelFlow AI a besoin d'accéder à la caméra pour la traduction visuelle.</Text>
                  <TouchableOpacity onPress={requestCameraPermission} className="bg-primary px-6 py-3 rounded-full">
                    <Text className="text-white font-bold">Autoriser la caméra</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="flex-1 rounded-[32px] overflow-hidden bg-black relative border border-white/10">
                  <CameraView 
                    style={{ flex: 1 }} 
                    facing="back"
                    ref={cameraRef}
                  />

                  {!!isScanning && (
                    <View className="absolute inset-0 bg-black/60 items-center justify-center z-10">
                      <Animated.View entering={FadeIn} className="items-center">
                        <Ionicons name="scan-outline" size={80} color="#FF6B35" />
                        <Text className="text-white mt-4 font-bold text-lg">Analyse visuelle...</Text>
                      </Animated.View>
                    </View>
                  )}

                  {(!!translatedText && !isScanning) && (
                    <View className="absolute inset-0 bg-black/80 p-6 pt-10 z-20">
                      <TouchableOpacity 
                        className="absolute top-4 right-4 bg-white/20 w-10 h-10 rounded-full items-center justify-center z-30"
                        onPress={() => setTranslationResult('', '')}
                      >
                        <Ionicons name="close" size={20} color="white" />
                      </TouchableOpacity>
                      
                      <ScrollView showsVerticalScrollIndicator={false}>
                        <Text className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-2">Texte détecté</Text>
                        <Text className="text-white text-lg font-medium mb-8">"{String(sourceText)}"</Text>
                        
                        <View className="h-px bg-white/20 w-full mb-8" />
                        
                        <Text className="text-primary text-xs font-bold tracking-widest uppercase mb-2">Traduction ({String(targetLanguage)})</Text>
                        <Text className="text-white text-3xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>{String(translatedText)}</Text>
                      </ScrollView>
                    </View>
                  )}

                  {(!isScanning && !translatedText) && (
                    <View className="absolute bottom-8 left-0 right-0 items-center z-10">
                      <TouchableOpacity 
                        onPress={handleTakePicture}
                        className="w-20 h-20 rounded-full border-4 border-white items-center justify-center"
                      >
                        <View className="w-16 h-16 rounded-full bg-white/50" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </View>
          </SafeAreaView>
        </View>
      )}

      {/* Language Modal */}
      <Modal visible={langModalVisible} transparent animationType="fade">
        <Pressable className="flex-1 bg-black/60 justify-end" onPress={() => setLangModalVisible(false)}>
          <View className="bg-[#1A0533] rounded-t-3xl border-t border-white/10 p-6 pb-12 w-full">
            <Text className="text-white text-xl font-bold mb-6">
              Choisir la langue {langSelectionType === 'source' ? 'source' : 'cible'}
            </Text>
            {AVAILABLE_LANGUAGES.map((lang) => (
              <TouchableOpacity 
                key={lang.code}
                className="py-4 border-b border-white/5 flex-row justify-between items-center"
                onPress={() => selectLanguage(lang.code)}
              >
                <Text className={`text-lg font-medium ${(langSelectionType === 'source' ? sourceLanguage : targetLanguage) === lang.code ? 'text-primary' : 'text-white'}`}>
                  {lang.name}
                </Text>
                {(langSelectionType === 'source' ? sourceLanguage : targetLanguage) === lang.code && (
                  <Ionicons name="checkmark-circle" size={24} color="#FF6B35" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* History Modal */}
      <Modal visible={historyModalVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView className="flex-1 bg-[#1A0533]">
          <View className="px-6 pt-6 pb-4 border-b border-white/10 flex-row justify-between items-center bg-[#1A0533]">
            <Text className="text-white text-xl font-bold">Historique</Text>
            <TouchableOpacity onPress={() => setHistoryModalVisible(false)} className="bg-white/10 p-2 rounded-full">
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1 px-6">
            {history.length === 0 ? (
              <View className="flex-1 justify-center items-center mt-32">
                <Ionicons name="time-outline" size={60} color="rgba(255,255,255,0.2)" />
                <Text className="text-gray-400 mt-4 font-medium text-center">Aucune traduction enregistrée.</Text>
              </View>
            ) : (
              <View className="mt-4 pb-12">
                <View className="flex-row justify-between items-center mb-6">
                  <Text className="text-gray-400 text-sm">{history.length} traductions</Text>
                  <TouchableOpacity onPress={clearHistory}>
                    <Text className="text-primary font-bold text-sm">Tout effacer</Text>
                  </TouchableOpacity>
                </View>
                {history.map((item) => (
                  <View key={item.id} className="bg-white/5 rounded-2xl p-5 mb-4 border border-white/5">
                    <View className="flex-row justify-between items-start mb-2">
                      <View className="bg-white/10 px-2 py-1 rounded">
                        <Text className="text-gray-300 text-xs font-bold">{getLangName(item.sourceLanguage)} → {getLangName(item.targetLanguage)}</Text>
                      </View>
                      <Text className="text-gray-500 text-xs">
                        {new Date(item.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>
                    <Text className="text-white text-lg font-medium mt-1">"{item.sourceText}"</Text>
                    <Text className="text-primary text-xl font-bold mt-2" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>{item.translatedText}</Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
