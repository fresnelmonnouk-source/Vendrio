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

  async resetPassword(email: string, redirectTo?: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectTo,
    });
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  },

  async updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  },

  async signUp(email: string, password: string, firstName: string, lastName: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          firstName,
          lastName,
          role: 'traveler',
        },
      },
    });

    if (error) {
      // Détecter les erreurs de connexion pour aider au debug
      if (error.message.includes('fetch') || error.message.includes('Network request failed')) {
        return { 
          success: false, 
          error: "Erreur réseau. Vérifiez votre connexion internet et que Supabase n'est pas bloqué." 
        };
      }
      return { success: false, error: error.message };
    }

    return { success: true, user: data.user };
  },

  async verifyOtp(email: string, token: string, type: 'signup' | 'recovery' = 'signup') {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    if (data.session) {
      useAuthStore.getState().setSession(data.session);
    }
    
    return { success: true, data };
  },

  async updateProfile(updates: { firstName?: string; lastName?: string; avatarUrl?: string }) {
    const { data, error } = await supabase.auth.updateUser({
      data: updates,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    if (data.user) {
      // Mettre à jour le store local
      const currentProfile = useAuthStore.getState().profile;
      if (currentProfile) {
        useAuthStore.getState().setProfile({
          ...currentProfile,
          firstName: updates.firstName ?? currentProfile.firstName,
          lastName: updates.lastName ?? currentProfile.lastName,
          avatarUrl: updates.avatarUrl ?? currentProfile.avatarUrl,
        });
      }
    }

    return { success: true, user: data.user };
  },
};
