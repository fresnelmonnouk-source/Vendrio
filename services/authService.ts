import { supabase } from './supabase';
import { useAuthStore } from '../stores/authStore';

export const authService = {
  async signInWithEmail(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return { success: false, error: error.message };
    }
    useAuthStore.getState().setSession(data.session);
    return { success: true, data };
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { success: false, error: error.message };
    }
    useAuthStore.getState().logout();
    return { success: true };
  },

  async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  }
};
