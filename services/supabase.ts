import 'react-native-get-random-values';
import 'react-native-url-polyfill/auto';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('[Supabase] URL ou Clé Anon manquante dans le .env !');
}

// Adaptateur SecureStore avec support du "chunking" pour éviter la limite de 2048 octets
const CHUNK_SIZE = 2000;

const LargeSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      // 1. Tenter de récupérer la valeur directe
      const value = await SecureStore.getItemAsync(key);
      
      // Si la valeur n'est pas "chunked", on la renvoie
      if (value && !value.startsWith('__chunked:')) {
        return value;
      }
      
      // Si c'est "chunked", on récupère les morceaux
      if (value && value.startsWith('__chunked:')) {
        const count = parseInt(value.split(':')[1], 10);
        let completeValue = '';
        for (let i = 0; i < count; i++) {
          const part = await SecureStore.getItemAsync(`${key}_part${i}`);
          completeValue += part || '';
        }
        return completeValue;
      }
      
      return null;
    } catch (e) {
      return null;
    }
  },

  setItem: async (key: string, value: string): Promise<void> => {
    try {
      if (value.length <= CHUNK_SIZE) {
        // Nettoyage au cas où il y avait des chunks avant
        await LargeSecureStoreAdapter.removeItem(key);
        await SecureStore.setItemAsync(key, value);
      } else {
        // Découpage en morceaux
        const count = Math.ceil(value.length / CHUNK_SIZE);
        for (let i = 0; i < count; i++) {
          const chunk = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
          await SecureStore.setItemAsync(`${key}_part${i}`, chunk);
        }
        // Stockage du marqueur de chunks
        await SecureStore.setItemAsync(key, `__chunked:${count}`);
      }
    } catch (e) {
      console.error('[SecureStore] Erreur setItem:', e);
    }
  },

  removeItem: async (key: string): Promise<void> => {
    try {
      const value = await SecureStore.getItemAsync(key);
      if (value && value.startsWith('__chunked:')) {
        const count = parseInt(value.split(':')[1], 10);
        for (let i = 0; i < count; i++) {
          await SecureStore.deleteItemAsync(`${key}_part${i}`);
        }
      }
      await SecureStore.deleteItemAsync(key);
    } catch (e) {
      // Ignorer
    }
  },
};

export { supabaseAnonKey };

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: LargeSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/** Force le refresh du token si expiré ou expirant dans < 60 s.
 *  Si le refresh token est aussi invalide, signe out proprement. */
export const ensureSession = async () => {
  let { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const expiresAt = (session.expires_at ?? 0) * 1000;
  if (expiresAt < Date.now() + 60_000) {
    const { data, error } = await supabase.auth.refreshSession();
    if (error || !data.session) {
      console.warn('[Supabase] Refresh token invalide — déconnexion');
      await supabase.auth.signOut();
      return null;
    }
    session = data.session;
  }
  return session;
};
