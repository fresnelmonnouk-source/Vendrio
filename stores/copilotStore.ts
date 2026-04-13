import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CopilotHistory } from '../types/copilot';

interface CopilotState {
  // Config
  botName: string;
  sourceLanguage: string;
  targetLanguage: string;
  copilotMode: 'voice' | 'camera';

  // Real-time states
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;

  // Current translation
  sourceText: string;
  translatedText: string;

  // History
  history: CopilotHistory[];

  // Actions
  setCopilotMode: (mode: 'voice' | 'camera') => void;
  setSourceLanguage: (lang: string) => void;
  setTargetLanguage: (lang: string) => void;
  startListening: () => void;
  stopListening: () => void;
  setProcessing: (status: boolean) => void;
  setSpeaking: (status: boolean) => void;
  setTranslationResult: (source: string, translated: string) => void;
  addToHistory: (item: Omit<CopilotHistory, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
  setBotName: (name: string) => void;
}

export const useCopilotStore = create<CopilotState>()(
  persist(
    (set) => ({
      botName: 'KIKO',
      sourceLanguage: 'fr',
      targetLanguage: 'ja', // Default to Japanese based on Phase 2
      copilotMode: 'voice',

      isListening: false,
      isProcessing: false,
      isSpeaking: false,

      sourceText: '',
      translatedText: '',

      history: [],

      setCopilotMode: (mode) => set({ copilotMode: mode }),
      setSourceLanguage: (lang) => set({ sourceLanguage: lang }),
      setTargetLanguage: (lang) => set({ targetLanguage: lang }),

      startListening: () =>
        set({
          isListening: true,
          isProcessing: false,
          isSpeaking: false,
          sourceText: '',
          translatedText: '',
        }),

      stopListening: () => set({ isListening: false }),

      setProcessing: (status) => set({ isProcessing: status }),

      setSpeaking: (status) => set({ isSpeaking: status }),

      setTranslationResult: (source, translated) =>
        set({
          sourceText: source,
          translatedText: translated,
          isProcessing: false,
        }),

      addToHistory: (item) =>
        set((state) => ({
          history: [
            {
              ...item,
              id: Math.random().toString(36).substring(7),
              timestamp: new Date().toISOString(),
            },
            ...state.history,
          ],
        })),

      clearHistory: () => set({ history: [] }),

      setBotName: (name) => set({ botName: name }),
    }),
    {
      name: 'copilot-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        history: state.history,
        targetLanguage: state.targetLanguage,
        botName: state.botName,
      }),
    },
  ),
);
