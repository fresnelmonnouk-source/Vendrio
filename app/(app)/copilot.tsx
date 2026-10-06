import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AudioModule,
  AudioQuality,
  IOSOutputFormat,
  createAudioPlayer,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioRecorder,
  type RecordingOptions,
} from 'expo-audio';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useCopilotStore } from '../../stores/copilotStore';
import { transcribeAudio, translateText, synthesizeSpeech } from '../../services/googleCloud';

// WAV PCM 16 kHz mono : format attendu par l'Edge Function kiko-processor (LINEAR16 / 16000 Hz)
const RECORDING_OPTIONS: RecordingOptions = {
  extension: '.wav',
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 256000,
  android: {
    extension: '.wav',
    outputFormat: 'default',
    audioEncoder: 'default',
    sampleRate: 16000,
  },
  ios: {
    extension: '.wav',
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.HIGH,
    sampleRate: 16000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: { mimeType: 'audio/webm', bitsPerSecond: 128000 },
};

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
  { code: 'ar', name: 'Arabe' },
];

const getLangName = (code: string) => {
  const lang = AVAILABLE_LANGUAGES.find((l) => l.code === code);
  return lang ? lang.name : code.toUpperCase();
};

export default function CopilotScreen() {
  const {
    isListening,
    isProcessing,
    isSpeaking,
    sourceText,
    translatedText,
    targetLanguage,
    sourceLanguage,
    copilotMode,
    startListening,
    stopListening,
    setProcessing,
    setTranslationResult,
    addToHistory,
    history,
    clearHistory,
    setSourceLanguage,
    setTargetLanguage,
    setCopilotMode,
    botName,
  } = useCopilotStore();

  const router = useRouter();
  const [recording, setRecording] = useState<AudioRecorder | null>(null);
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [langSelectionType, setLangSelectionType] = useState<'source' | 'target'>('source');
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const recordingStartTime = React.useRef<number>(0);
  const isStopping = React.useRef<boolean>(false);

  // Animation values
  const pulseAnim = useSharedValue(1);

  useEffect(() => {
    if (isListening) {
      pulseAnim.value = withRepeat(
        withTiming(1.2, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      );
    } else {
      pulseAnim.value = withTiming(1, { duration: 300 });
    }
  }, [isListening]);

  // Cleanup for audio recording
  useEffect(() => {
    return () => {
      if (recording?.isRecording) {
        recording.stop().catch((err) => {
          console.log('Cleanup recording error:', err);
        });
      }
    };
  }, [recording]);

  const animatedMicStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseAnim.value }],
  }));

  async function handleStartRecording() {
    isStopping.current = false;
    if (recording) {
      try {
        if (recording.isRecording) await recording.stop();
        setRecording(null);
      } catch (e) {}
    }

    try {
      const permission = await requestRecordingPermissionsAsync();
      if (permission.granted) {
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });

        const recorder = new AudioModule.AudioRecorder(RECORDING_OPTIONS);
        await recorder.prepareToRecordAsync();
        recorder.record();
        recordingStartTime.current = Date.now();
        setRecording(recorder);
        startListening();
      } else {
        alert('Permission de microphone refusée');
      }
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  }

  async function handleStopRecording() {
    if (!recording || isStopping.current) return;
    isStopping.current = true;

    stopListening();
    // Protection contre les clics trop rapides (< 500ms)
    const duration = Date.now() - recordingStartTime.current;
    if (duration < 500) {
      // On attend un petit peu pour laisser le buffer se remplir avant de stopper
      await new Promise(resolve => setTimeout(resolve, 500 - duration));
    }

    try {
      await recording.stop();
      const uri = recording.uri;
      setRecording(null);

      if (uri) {
        const transcribed = await transcribeAudio(uri);
        const translated = await translateText(transcribed, targetLanguage);

        setTranslationResult(transcribed, translated);

        addToHistory({
          userId: 'local-user',
          sourceText: transcribed,
          translatedText: translated,
          sourceLanguage: sourceLanguage || 'fr',
          targetLanguage,
          type: 'voice',
        });
      }
    } catch (err: any) {
      const errMsg = err.message || String(err);
      // Gestion gracieuse des erreurs de buffer ou d'état (insensible à la casse)
      if (
        errMsg.toLowerCase().includes('no valid audio data') || 
        errMsg.toLowerCase().includes('recorder does not exist') ||
        errMsg.toLowerCase().includes('already been unloaded')
      ) {
        console.log('[Copilot] Enregistrement ignoré (muet ou déjà stoppé).');
      } else {
        console.error('Failed to stop recording:', errMsg);
      }
      setRecording(null);
      setProcessing(false);
      stopListening();
      isStopping.current = false;
    }
  }

  async function playTranslation() {
    if (!translatedText) return;
    try {
      const audioUrl = await synthesizeSpeech(translatedText, targetLanguage);
      if (audioUrl) {
        const player = createAudioPlayer({ uri: audioUrl });
        // Libère le lecteur natif une fois la lecture terminée
        player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) player.remove();
        });
        player.play();
      }
    } catch (err) {
      console.error('Failed to play TTS', err);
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
        <TouchableOpacity
          onPress={() => {}}
          className="w-10 h-10 bg-white/10 rounded-full items-center justify-center"
        >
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
          className="flex-1 py-2.5 rounded-full items-center bg-[#7C3AED] shadow-lg"
          onPress={() => setCopilotMode('voice')}
        >
          <Text className="font-bold text-xs tracking-wider text-white">VOIX</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 py-2.5 rounded-full items-center"
          onPress={() => router.push('/copilot-camera')}
        >
          <Text className="font-bold text-xs tracking-wider text-gray-400">CAMÉRA</Text>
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

      <ScrollView className="flex-1 px-6 mt-6">
        {!sourceText && !isListening && !isProcessing && (
          <View className="flex-1 justify-center items-center mt-32">
            <Ionicons name="mic-circle" size={100} color="rgba(255,255,255,0.1)" />
            <Text className="text-gray-400 text-center text-lg mt-6 font-medium">
              Maintenez le bouton enfoncé pour parler à {botName}
            </Text>
          </View>
        )}

        {isListening && !sourceText && (
          <View className="flex-1 justify-center items-center mt-32">
            <Text className="text-primary text-2xl font-bold italic">Je vous écoute...</Text>
          </View>
        )}

        {!!sourceText && (
          <View className="mb-8">
            <Text className="text-gray-400 text-xs font-bold tracking-widest mb-3 uppercase">
              VOUS DITES
            </Text>
            <Text
              className="text-white text-3xl font-bold"
              style={{ fontFamily: 'PlayfairDisplay_700Bold' }}
            >
              {`"${sourceText}"`}
            </Text>
          </View>
        )}

        {isProcessing && (
          <View className="flex-row items-center mt-10">
            <View className="w-4 h-4 rounded-full bg-primary mr-3" />
            <Text className="text-gray-300 font-bold text-lg">
              {botName} traduit votre phrase...
            </Text>
          </View>
        )}

        {!!translatedText && (
          <View className="mt-8 border-t border-white/10 pt-8 flex-1 pb-10">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-[#7C3AED] text-xs font-bold tracking-widest uppercase">{`traduction (${targetLanguage})`}</Text>
              <TouchableOpacity className="bg-white/10 p-3 rounded-full" onPress={playTranslation}>
                <Ionicons name="volume-high" size={20} color="white" />
              </TouchableOpacity>
            </View>
            <Text
              className="text-white text-4xl font-bold"
              style={{ fontFamily: 'PlayfairDisplay_700Bold' }}
            >
              {translatedText}
            </Text>
          </View>
        )}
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
        <Text
          className={`mt-6 font-bold tracking-widest uppercase text-xs ${isListening ? 'text-primary' : 'text-gray-400'}`}
        >
          {isListening ? 'Enregistrement...' : 'Maintenir pour parler'}
        </Text>
      </View>

      {/* Language Modal */}
      <Modal visible={langModalVisible} transparent animationType="fade">
        <Pressable
          className="flex-1 bg-black/60 justify-end"
          onPress={() => setLangModalVisible(false)}
        >
          <View className="bg-[#1A0533] rounded-t-3xl border-t border-white/10 p-6 pb-12 w-full">
            <Text className="text-white text-xl font-bold mb-6">
              {`Choisir la langue ${langSelectionType === 'source' ? 'source' : 'cible'}`}
            </Text>
            {AVAILABLE_LANGUAGES.map((lang) => (
              <TouchableOpacity
                key={lang.code}
                className="py-4 border-b border-white/5 flex-row justify-between items-center"
                onPress={() => selectLanguage(lang.code)}
              >
                <Text
                  className={`text-lg font-medium ${(langSelectionType === 'source' ? sourceLanguage : targetLanguage) === lang.code ? 'text-primary' : 'text-white'}`}
                >
                  {lang.name}
                </Text>
                {(langSelectionType === 'source' ? sourceLanguage : targetLanguage) ===
                  lang.code && <Ionicons name="checkmark-circle" size={24} color="#FF6B35" />}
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
            <TouchableOpacity
              onPress={() => setHistoryModalVisible(false)}
              className="bg-white/10 p-2 rounded-full"
            >
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </View>
          <ScrollView className="flex-1 px-6">
            {history.length === 0 ? (
              <View className="flex-1 justify-center items-center mt-32">
                <Ionicons name="time-outline" size={60} color="rgba(255,255,255,0.2)" />
                <Text className="text-gray-400 mt-4 font-medium text-center">
                  Aucune traduction enregistrée.
                </Text>
              </View>
            ) : (
              <View className="mt-4 pb-12">
                <View className="flex-row justify-between items-center mb-6">
                  <Text className="text-gray-400 text-sm">{`${history.length} traductions`}</Text>
                  <TouchableOpacity onPress={clearHistory}>
                    <Text className="text-primary font-bold text-sm">Tout effacer</Text>
                  </TouchableOpacity>
                </View>
                {history.map((item) => (
                  <View
                    key={item.id}
                    className="bg-white/5 rounded-2xl p-5 mb-4 border border-white/5"
                  >
                    <View className="flex-row justify-between items-start mb-2">
                      <View className="bg-white/10 px-2 py-1 rounded">
                        <Text className="text-gray-300 text-xs font-bold">{`${getLangName(item.sourceLanguage)} → ${getLangName(item.targetLanguage)}`}</Text>
                      </View>
                      <Text className="text-gray-500 text-xs">
                        {new Date(item.timestamp).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                    <Text className="text-white text-lg font-medium mt-1">{`"${item.sourceText}"`}</Text>
                    <Text
                      className="text-primary text-xl font-bold mt-2"
                      style={{ fontFamily: 'PlayfairDisplay_700Bold' }}
                    >
                      {item.translatedText}
                    </Text>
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
