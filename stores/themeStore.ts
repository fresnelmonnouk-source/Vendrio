import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemeName } from '../constants/theme';

const KEY = 'vendrio.theme';

interface ThemeState {
  theme: ThemeName;
  hydrated: boolean;
  setTheme: (t: ThemeName) => void;
  hydrate: () => Promise<void>;
}

// Sombre par défaut (direction « Nuit · Lagon »), préférence persistée.
export const useThemeStore = create<ThemeState>((set) => ({
  theme: 'dark',
  hydrated: false,
  setTheme: (theme) => {
    set({ theme });
    AsyncStorage.setItem(KEY, theme).catch(() => {});
  },
  hydrate: async () => {
    try {
      const saved = await AsyncStorage.getItem(KEY);
      if (saved === 'dark' || saved === 'light') set({ theme: saved });
    } catch {
      // stockage indisponible : on garde le défaut
    } finally {
      set({ hydrated: true });
    }
  },
}));
