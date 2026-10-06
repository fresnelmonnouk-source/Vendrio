import React, { useState, useEffect } from 'react';
import { View, ScrollView, Modal, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Check,
  Clock,
  FirstAidKit,
  Microphone,
  PencilSimple,
  Scan,
  Sparkle,
  SpeakerHigh,
  ArrowsLeftRight,
  X,
} from 'phosphor-react-native';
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
import { useCopilotStore } from '../../stores/copilotStore';
import { transcribeAudio, translateText, synthesizeSpeech } from '../../services/googleCloud';
import { Screen, Txt, BackButton, IconButton, useTheme } from '../../components/ui';
import { ActionTile } from '../../components/copilot/ActionTile';
import { ChatBubble } from '../../components/copilot/ChatBubble';
import { MicButton } from '../../components/copilot/MicButton';
import { WaveBars } from '../../components/copilot/WaveBars';
import { ThemedModalRoot } from '../../components/copilot/ThemedModalRoot';
import { kikoSize } from '../../components/copilot/tokens';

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

// Suggestions de l'accueil KIKO : ouvrent le chat d'assistance avec la question pré-envoyée.
const SUGGESTIONS = [
  "Où manger du ramen ce soir ?",
  'Comment aller à Fushimi Inari ?',
  "Numéros d'urgence au Japon ?",
];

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
  const { c, accent } = useTheme();
  // Présentation : « home » = accueil KIKO (tuiles), « voice » = traduction vocale
  const [view, setView] = useState<'home' | 'voice'>('home');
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

  const openVoice = () => {
    setCopilotMode('voice');
    setView('voice');
  };

  const openAssistant = (q?: string) => {
    const base = '/bot-voyage/assistance';
    router.push((q ? `${base}?q=${encodeURIComponent(q)}` : base) as any);
  };

  const currentLang = langSelectionType === 'source' ? sourceLanguage : targetLanguage;

  const langPill = (type: 'source' | 'target', code: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Langue ${type === 'source' ? 'source' : 'cible'} : ${getLangName(code)}. Modifier`}
      onPress={() => openLangModal(type)}
      className="min-h-[44px] px-5 rounded-full bg-v-surface border border-v-border items-center justify-center active:opacity-70"
    >
      <Txt variant="rowTitle">{getLangName(code)}</Txt>
    </Pressable>
  );

  return (
    <Screen>
      {view === 'home' ? (
        <>
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View className="items-end">
              <IconButton accessibilityLabel="Historique des traductions" onPress={() => setHistoryModalVisible(true)}>
                <Clock size={20} color={c.text} weight="regular" />
              </IconButton>
            </View>

            <View className="items-center mt-2 mb-6">
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                className="w-[84px] h-[84px] rounded-[28px] bg-v-accent-tint border items-center justify-center"
                style={{ borderColor: 'rgba(94,211,192,0.4)' }}
              >
                <Sparkle size={44} color={accent} weight="fill" />
              </View>
              <Txt
                variant="h1"
                accessibilityRole="header"
                style={{ fontSize: 26, lineHeight: 31 }}
                className="text-center mt-6"
              >
                Que puis-je faire pour vous ?
              </Txt>
              <Txt variant="bodyLg" tone="muted" className="text-center mt-2">
                {`Je suis ${botName}, votre assistant de voyage.`}
              </Txt>
            </View>

            <View className="flex-row mb-3" style={{ gap: 12 }}>
              <ActionTile
                icon={<Microphone size={22} color={accent} weight="regular" />}
                title="Traduction vocale"
                subtitle={`${getLangName(sourceLanguage)} ⇄ ${getLangName(targetLanguage)}`}
                onPress={openVoice}
              />
              <ActionTile
                icon={<Scan size={22} color={accent} weight="regular" />}
                title="Traduction visuelle"
                subtitle="Menus, panneaux"
                onPress={() => router.push('/copilot-camera')}
              />
            </View>
            <View className="flex-row" style={{ gap: 12 }}>
              <ActionTile
                icon={<PencilSimple size={22} color={accent} weight="regular" />}
                title="Nouveau carnet"
                subtitle="Lieu, période, saison"
                onPress={() => router.push('/creer')}
              />
              <ActionTile
                icon={<FirstAidKit size={22} color={accent} weight="regular" />}
                title="Assistance"
                subtitle="Imprévu, urgence"
                onPress={() => openAssistant()}
              />
            </View>

            <Txt variant="section" tone="muted" className="mt-8 mb-3 ml-1" accessibilityRole="header">
              Suggestions
            </Txt>
            {SUGGESTIONS.map((s) => (
              <Pressable
                key={s}
                accessibilityRole="button"
                accessibilityLabel={`Demander à ${botName} : ${s}`}
                onPress={() => openAssistant(s)}
                className="min-h-[48px] rounded-[16px] border border-v-outline px-4 py-3 mb-2 justify-center active:opacity-70"
              >
                <Txt variant="bodySm">{s}</Txt>
              </Pressable>
            ))}
          </ScrollView>

          <View className="flex-row items-center px-4 pb-3 pt-2" style={{ gap: 12 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Poser une question à ${botName}`}
              onPress={() => openAssistant()}
              style={{ height: kikoSize.kikoField, borderColor: '#2A3A3A' }}
              className="flex-1 rounded-full bg-v-surface border flex-row items-center pl-[18px] pr-2 active:opacity-80"
            >
              <Sparkle size={17} color={accent} weight="fill" />
              <Txt variant="bodySm" tone="muted" className="flex-1 ml-3" numberOfLines={1}>
                {`Demandez à ${botName}…`}
              </Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ouvrir la traduction vocale"
              onPress={openVoice}
              style={{ width: kikoSize.sendButton, height: kikoSize.sendButton, borderRadius: kikoSize.sendButton / 2 }}
              className="bg-v-accent items-center justify-center active:opacity-80"
            >
              <Microphone size={22} color="#0E0F12" weight="regular" />
            </Pressable>
          </View>
        </>
      ) : (
        <>
          {/* En-tête : retour + paire de langues */}
          <View className="flex-row items-center px-4 pt-3">
            <BackButton onPress={() => setView('home')} />
            <View className="flex-1 flex-row justify-center items-center" style={{ gap: 12 }}>
              {langPill('source', sourceLanguage)}
              <ArrowsLeftRight size={16} color={accent} weight="regular" />
              {langPill('target', targetLanguage)}
            </View>
            <View className="w-[44px]" />
          </View>

          <ScrollView
            className="flex-1 px-4 mt-6"
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 16 }}
            showsVerticalScrollIndicator={false}
          >
            {!sourceText && !isListening && !isProcessing && (
              <View className="flex-1 justify-center items-center mt-24 px-6">
                <Microphone size={44} color={c.textFaint} weight="regular" />
                <Txt variant="bodyLg" tone="muted" className="text-center mt-4">
                  {`Maintenez le bouton enfoncé pour parler à ${botName}`}
                </Txt>
              </View>
            )}

            {!sourceText && isListening && (
              <View className="flex-1 justify-center items-center mt-24">
                <Txt variant="h2" tone="accent" accessibilityLiveRegion="polite">
                  Je vous écoute…
                </Txt>
              </View>
            )}

            {!!sourceText && <ChatBubble side="send" text={sourceText} />}

            {isProcessing && (
              <View accessibilityLiveRegion="polite" className="flex-row items-center mt-2">
                <View className="w-3 h-3 rounded-full bg-v-accent mr-3" />
                <Txt variant="label" tone="muted">
                  {`${botName} traduit votre phrase…`}
                </Txt>
              </View>
            )}

            {!!translatedText && (
              <ChatBubble
                side="recv"
                text={translatedText}
                secondary={`Traduction · ${getLangName(targetLanguage)}`}
                secondaryAccent
                footer={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Écouter la traduction"
                    onPress={playTranslation}
                    hitSlop={8}
                    className="mt-2 min-h-[44px] flex-row items-center self-start active:opacity-70"
                  >
                    <SpeakerHigh size={20} color={accent} weight="regular" />
                    <Txt variant="label" tone="accent" className="ml-2">
                      Écouter
                    </Txt>
                  </Pressable>
                }
              />
            )}
          </ScrollView>

          {/* Micro push-to-talk */}
          <View className="items-center pb-6 pt-2">
            <WaveBars active={isListening} />
            <View className="mt-2">
              <MicButton
                listening={isListening}
                disabled={isProcessing}
                onPressIn={handleStartRecording}
                onPressOut={handleStopRecording}
              />
            </View>
            <Txt
              variant="meta"
              tone={isListening ? 'accent' : 'muted'}
              className="mt-1"
              accessibilityLiveRegion="polite"
            >
              {isListening ? 'Enregistrement en cours…' : 'Maintenez pour parler'}
            </Txt>
          </View>
        </>
      )}

      {/* Language Modal */}
      <Modal visible={langModalVisible} transparent animationType="fade" onRequestClose={() => setLangModalVisible(false)}>
        <ThemedModalRoot>
          <Pressable
            accessibilityLabel="Fermer"
            className="flex-1 justify-end"
            style={{ backgroundColor: 'rgba(5,6,7,0.45)' }}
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
              {AVAILABLE_LANGUAGES.map((lang) => {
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
            <IconButton accessibilityLabel="Fermer l'historique" onPress={() => setHistoryModalVisible(false)}>
              <X size={20} color={c.text} weight="regular" />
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
                  <View key={item.id} className="bg-v-surface rounded-[20px] p-4 mb-3 border border-v-border">
                    <View className="flex-row justify-between items-center mb-2">
                      <View className="bg-v-accent-tint px-2 py-1 rounded-full">
                        <Txt variant="badge" tone="accent">{`${getLangName(item.sourceLanguage)} → ${getLangName(item.targetLanguage)}`}</Txt>
                      </View>
                      <Txt variant="meta" tone="faint">
                        {new Date(item.timestamp).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Txt>
                    </View>
                    <Txt variant="body" tone="muted">{item.sourceText}</Txt>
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
