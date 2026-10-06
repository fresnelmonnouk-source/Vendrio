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
import { ArrowsLeftRight, Check, Clock, Microphone, SpeakerHigh, X } from 'phosphor-react-native';
import React, { useState, useEffect } from 'react';
import { View, ScrollView, Modal, Pressable } from 'react-native';

import { ChatBubble } from '../../components/copilot/ChatBubble';
import { MicButton } from '../../components/copilot/MicButton';
import { ThemedModalRoot } from '../../components/copilot/ThemedModalRoot';
import { WaveBars } from '../../components/copilot/WaveBars';
import { LANGUAGES, getLangName, getLangNative } from '../../components/copilot/langs';
import { Screen, Txt, BackButton, IconButton, useTheme } from '../../components/ui';
import { transcribeAudio, translateText, synthesizeSpeech } from '../../services/googleCloud';
import { useCopilotStore } from '../../stores/copilotStore';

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

// Traduction vocale : plein cadre, sans barre d'onglets (route masquée `href: null`).
export default function CopilotVoiceScreen() {
  const {
    isListening,
    isProcessing,
    sourceText,
    translatedText,
    targetLanguage,
    sourceLanguage,
    startListening,
    stopListening,
    setProcessing,
    setTranslationResult,
    addToHistory,
    history,
    clearHistory,
    setSourceLanguage,
    setTargetLanguage,
    botName,
  } = useCopilotStore();

  const { c, accent } = useTheme();
  const [recording, setRecording] = useState<AudioRecorder | null>(null);
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [langSelectionType, setLangSelectionType] = useState<'source' | 'target'>('source');
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const recordingStartTime = React.useRef<number>(0);
  const isStopping = React.useRef<boolean>(false);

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
      await new Promise((resolve) => setTimeout(resolve, 500 - duration));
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

  const currentLang = langSelectionType === 'source' ? sourceLanguage : targetLanguage;

  const langPill = (type: 'source' | 'target', code: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Langue ${type === 'source' ? 'source' : 'cible'} : ${getLangName(code)}. Modifier`}
      onPress={() => openLangModal(type)}
      hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
      className="rounded-full bg-v-surface px-[14px] py-2 active:opacity-70"
    >
      <Txt variant="rowTitle" style={{ fontFamily: 'Manrope_800ExtraBold' }}>
        {getLangNative(code)}
      </Txt>
    </Pressable>
  );

  return (
    <Screen>
      {/* En-tête : retour + paire de langues + historique */}
      <View className="flex-row items-center px-[18px] pt-2" style={{ gap: 12 }}>
        <BackButton />
        <View className="flex-1 flex-row justify-center items-center" style={{ gap: 10 }}>
          {langPill('source', sourceLanguage)}
          <ArrowsLeftRight size={16} color={accent} weight="regular" />
          {langPill('target', targetLanguage)}
        </View>
        <IconButton
          accessibilityLabel="Historique des traductions"
          onPress={() => setHistoryModalVisible(true)}
        >
          <Clock size={18} color={c.text} weight="regular" />
        </IconButton>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingVertical: 20, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {!sourceText && !isListening && !isProcessing && (
          <View className="flex-1 justify-center items-center px-6">
            <Microphone size={44} color={c.textFaint} weight="regular" />
            <Txt variant="bodyLg" tone="muted" className="text-center mt-4">
              {`Maintenez le bouton enfoncé pour parler à ${botName}`}
            </Txt>
          </View>
        )}

        {!sourceText && isListening && (
          <View className="flex-1 justify-center items-center">
            <Txt variant="h2" tone="accent" accessibilityLiveRegion="polite">
              Je vous écoute…
            </Txt>
          </View>
        )}

        {!!sourceText && (
          <ChatBubble
            side="send"
            text={sourceText}
            secondary={translatedText || undefined}
            footer={
              translatedText ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Écouter la traduction"
                  onPress={playTranslation}
                  hitSlop={8}
                  className="mt-1 min-h-[44px] flex-row items-center self-start active:opacity-70"
                >
                  <SpeakerHigh size={20} color={c.inverseText} weight="regular" />
                  <Txt variant="label" className="ml-2" style={{ color: c.inverseText }}>
                    {`Écouter · ${getLangName(targetLanguage)}`}
                  </Txt>
                </Pressable>
              ) : null
            }
          />
        )}

        {isProcessing && (
          <View accessibilityLiveRegion="polite" className="flex-row items-center">
            <View className="w-3 h-3 rounded-full bg-v-accent mr-3" />
            <Txt variant="label" tone="muted">
              {`${botName} traduit votre phrase…`}
            </Txt>
          </View>
        )}
      </ScrollView>

      {/* Micro push-to-talk */}
      <View className="items-center px-4 pb-6" style={{ gap: 14 }}>
        <WaveBars active={isListening} />
        <MicButton
          listening={isListening}
          disabled={isProcessing}
          onPressIn={handleStartRecording}
          onPressOut={handleStopRecording}
        />
        <Txt
          variant="label"
          tone={isListening ? 'accent' : 'muted'}
          accessibilityLiveRegion="polite"
        >
          {isListening ? 'Enregistrement en cours…' : 'Maintenez pour parler'}
        </Txt>
      </View>

      {/* Language Modal */}
      <Modal
        visible={langModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalVisible(false)}
      >
        <ThemedModalRoot>
          <Pressable
            accessibilityLabel="Fermer"
            className="flex-1 justify-end"
            style={{ backgroundColor: c.scrim }}
            onPress={() => setLangModalVisible(false)}
          >
            <Pressable
              onPress={() => {}}
              className="bg-v-bg border-t border-v-border px-5 pt-6 pb-10 w-full"
              style={{ borderTopLeftRadius: 28, borderTopRightRadius: 28 }}
            >
              <Txt variant="pageTitle" className="mb-3" accessibilityRole="header">
                {`Choisir la langue ${langSelectionType === 'source' ? 'source' : 'cible'}`}
              </Txt>
              {LANGUAGES.map((lang) => {
                const selected = currentLang === lang.code;
                return (
                  <Pressable
                    key={lang.code}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    className="min-h-[48px] border-b border-v-border flex-row justify-between items-center active:opacity-70"
                    onPress={() => selectLanguage(lang.code)}
                  >
                    <Txt variant="bodyLg" tone={selected ? 'accent' : 'text'}>
                      {lang.name}
                    </Txt>
                    {selected && <Check size={20} color={accent} weight="bold" />}
                  </Pressable>
                );
              })}
            </Pressable>
          </Pressable>
        </ThemedModalRoot>
      </Modal>

      {/* History Modal */}
      <Modal
        visible={historyModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setHistoryModalVisible(false)}
      >
        <ThemedModalRoot style={{ backgroundColor: c.bg }}>
          <View className="px-5 pt-6 pb-4 border-b border-v-border flex-row justify-between items-center">
            <Txt variant="pageTitle" accessibilityRole="header">
              Historique
            </Txt>
            <IconButton
              accessibilityLabel="Fermer l'historique"
              onPress={() => setHistoryModalVisible(false)}
            >
              <X size={18} color={c.text} weight="regular" />
            </IconButton>
          </View>
          <ScrollView className="flex-1 px-5">
            {history.length === 0 ? (
              <View className="flex-1 justify-center items-center mt-32">
                <Clock size={44} color={c.textFaint} weight="regular" />
                <Txt variant="bodyLg" tone="muted" className="mt-4 text-center">
                  Aucune traduction enregistrée.
                </Txt>
              </View>
            ) : (
              <View className="mt-4 pb-12">
                <View className="flex-row justify-between items-center mb-4">
                  <Txt variant="bodySm" tone="muted">{`${history.length} traductions`}</Txt>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tout effacer"
                    onPress={clearHistory}
                    className="min-h-[44px] justify-center active:opacity-70"
                  >
                    <Txt variant="label" tone="accent">
                      Tout effacer
                    </Txt>
                  </Pressable>
                </View>
                {history.map((item) => (
                  <View
                    key={item.id}
                    className="bg-v-surface rounded-[20px] p-4 mb-3 border border-v-border"
                  >
                    <View className="flex-row justify-between items-center mb-2">
                      <View className="bg-v-accent-tint px-2 py-1 rounded-full">
                        <Txt
                          variant="badge"
                          tone="accent"
                        >{`${getLangName(item.sourceLanguage)} → ${getLangName(item.targetLanguage)}`}</Txt>
                      </View>
                      <Txt variant="meta" tone="faint">
                        {new Date(item.timestamp).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Txt>
                    </View>
                    <Txt variant="body" tone="muted">
                      {item.sourceText}
                    </Txt>
                    <Txt variant="cardTitle" className="mt-2">
                      {item.translatedText}
                    </Txt>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </ThemedModalRoot>
      </Modal>
    </Screen>
  );
}
