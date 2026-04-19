import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';

interface SettingsState {
  language: string;
  currency: string;
  isSyncing: boolean;
  setLanguage: (lang: string) => Promise<void>;
  setCurrency: (curr: string) => Promise<void>;
  syncWithSupabase: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      language: 'Français',
      currency: 'EUR (€)',
      isSyncing: false,

      setLanguage: async (language) => {
        set({ language });
        await get().syncWithSupabase();
      },

      setCurrency: async (currency) => {
        set({ currency });
        await get().syncWithSupabase();
      },

      syncWithSupabase: async () => {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;

          set({ isSyncing: true });
          const { language, currency } = get();

          // Récupérer les préférences actuelles pour ne pas écraser les autres champs (pushPretrip, etc.)
          const { data: profile } = await supabase
            .from('profiles')
            .select('preferences')
            .eq('id', user.id)
            .single();

          const currentPrefs = profile?.preferences || {};
          
          await supabase
            .from('profiles')
            .update({
              preferences: {
                ...currentPrefs,
                language,
                currency,
              }
            })
            .eq('id', user.id);
        } catch (err) {
          console.error('[SettingsStore] Sync error:', err);
        } finally {
          set({ isSyncing: false });
        }
      },
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => AsyncStorage),
      // Ne pas persister isSyncing
      partialize: (state) => ({ language: state.language, currency: state.currency }),
    },
  ),
);
