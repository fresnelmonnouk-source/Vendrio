import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, Modal, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import { useCopilotStore } from '../../stores/copilotStore';
import { transcribeAudio, translateText, synthesizeSpeech } from '../../services/googleCloud';

export default function CopilotScreen() {
  const router = useRouter();
  const { 
    isListening, isProcessing, isSpeaking,
    sourceText, translatedText, targetLanguage, sourceLanguage,
    startListening, stopListening, setProcessing,
    setTranslationResult, addToHistory,
    setSourceLanguage, setTargetLanguage,
    botName
  } = useCopilotStore();

  const getLangName = (code: string) => {
    switch(code) {
      case 'fr': return 'Français';
      case 'ja': return 'Japonais';
      case 'en': return 'Anglais';
      case 'es': return 'Espagnol';
      default: return code.toUpperCase();
    }
  };

  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [langSelectionType, setLangSelectionType] = useState<'source' | 'target'>('source');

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

  const animatedMicStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseAnim.value }],
  }));

  async function handleStartRecording() {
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

  const AVAILABLE_LANGUAGES = [
    { code: 'fr', name: 'Français' },
    { code: 'ja', name: 'Japonais' },
    { code: 'en', name: 'Anglais' },
    { code: 'es', name: 'Espagnol' }
  ];

  return (
    <SafeAreaView className="flex-1 bg-[#1A0533]">
      {/* Header */}
      <View className="px-6 pt-6 pb-2 flex-row justify-between items-center">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-white/10 rounded-full items-center justify-center">
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-white font-bold text-lg tracking-wider">{botName} COPILOT</Text>
        <TouchableOpacity className="w-10 h-10 bg-white/10 rounded-full items-center justify-center">
          <Ionicons name="time-outline" size={20} color="white" />
        </TouchableOpacity>
      </View>

      {/* Language Selector Indicator */}
      <View className="px-6 mt-4 flex-row justify-center items-center">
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

      {/* Main Conversation Area */}
      <ScrollView className="flex-1 px-6 mt-10">
        {!sourceText && !isListening && !isProcessing && (
          <View className="flex-1 justify-center items-center mt-32">
            <Ionicons name="mic-circle" size={100} color="rgba(255,255,255,0.1)" />
            <Text className="text-gray-400 text-center text-lg mt-6 font-medium">Maintenez le bouton enfoncé pour parler à {botName}</Text>
          </View>
        )}

        {isListening && !sourceText && (
          <View className="flex-1 justify-center items-center mt-32">
            <Text className="text-primary text-2xl font-bold italic">Je vous écoute...</Text>
          </View>
        )}

        {sourceText ? (
          <View className="mb-8">
            <Text className="text-gray-400 text-xs font-bold tracking-widest mb-3">VOUS DITES</Text>
            <Text className="text-white text-3xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
              "{sourceText}"
            </Text>
          </View>
        ) : null}

        {isProcessing && (
          <View className="flex-row items-center mt-10">
            <View className="w-4 h-4 rounded-full bg-primary mr-3" />
            <Text className="text-gray-300 font-bold text-lg">{botName} traduit votre phrase...</Text>
          </View>
        )}

        {translatedText ? (
          <View className="mt-8 border-t border-white/10 pt-8">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-[#7C3AED] text-xs font-bold tracking-widest uppercase">traduction ({targetLanguage})</Text>
              <TouchableOpacity className="bg-white/10 p-3 rounded-full" onPress={playTranslation}>
                <Ionicons name="volume-high" size={20} color="white" />
              </TouchableOpacity>
            </View>
            <Text className="text-white text-4xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
              {translatedText}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Controls */}
      <View className="px-6 pb-12 pt-6 items-center">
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
    </SafeAreaView>
  );
}
