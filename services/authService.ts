import { supabase } from './supabase';
import { useAuthStore } from '../stores/authStore';
import { Profile } from '../types/user';

// Volontairement neutre : ne confirme pas explicitement qu'une adresse possède déjà un compte.
const ACCOUNT_EXISTS_MESSAGE =
  "Impossible de créer un compte avec cette adresse. Connectez-vous ou réinitialisez votre mot de passe.";

const translateError = (message: string): string => {
  const msg = message.toLowerCase();
  
  if (msg.includes('invalid login credentials')) {
    return "Email ou mot de passe incorrect. Veuillez vérifier vos identifiants.";
  }
  if (msg.includes('email not confirmed')) {
    return "Votre adresse email n'est pas encore confirmée. Vérifiez vos messages.";
  }
  if (msg.includes('user already registered')) {
    return ACCOUNT_EXISTS_MESSAGE;
  }
  if (msg.includes('session missing') || msg.includes('session expired') || msg.includes('jwt expired')) {
    return "Votre lien a expiré. Veuillez refaire une demande de réinitialisation.";
  }
  if (msg.includes('token has expired')) {
    return "Le code de vérification a expiré. Veuillez demander un nouveau code.";
  }
  if (msg.includes('invalid token') || msg.includes('otp incorrect')) {
    return "Le code saisi est incorrect. Veuillez réessayer.";
  }
  if (msg.includes('network request failed') || msg.includes('fetch')) {
    return "Problème de connexion réseau. Vérifiez votre accès internet.";
  }
  if (msg.includes('password should be')) {
    return "Le mot de passe doit contenir au moins 6 caractères.";
  }
  if (msg.includes('rate limit')) {
    return "Trop de tentatives. Veuillez patienter quelques minutes.";
  }

  // Message technique inconnu : on le journalise mais on n'expose rien à l'utilisateur
  console.warn('[authService] Erreur non traduite:', message);
  return "Une erreur est survenue. Veuillez réessayer.";
};

export const authService = {
  async signInWithEmail(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      // Supabase ne renvoie ce cas qu'après validation du mot de passe : pas de fuite d'existence de compte
      const needsConfirmation =
        error.code === 'email_not_confirmed' || error.message.toLowerCase().includes('email not confirmed');
      return { success: false, error: translateError(error.message), needsConfirmation };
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
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: redirectTo,
    });
    if (error) {
      return { success: false, error: translateError(error.message) };
    }
    return { success: true };
  },

  async updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return { success: false, error: translateError(error.message) };
    }
    return { success: true };
  },

  async signUp(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    extras?: {
      phone?: string;
      dateOfBirth?: string; // ISO: 'YYYY-MM-DD'
      nationality?: string; // ISO 3166-1 alpha-3
      gender?: 'M' | 'F' | 'X';
    },
  ) {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          firstName,
          lastName,
          role: 'traveler',
          phone: extras?.phone ?? null,
          dateOfBirth: extras?.dateOfBirth ?? null,
          nationality: extras?.nationality ?? null,
          gender: extras?.gender ?? null,
        },
      },
    });

    if (error) {
      return { success: false, error: translateError(error.message) };
    }

    if (data.user && data.user.identities && data.user.identities.length === 0) {
      return { success: false, error: ACCOUNT_EXISTS_MESSAGE };
    }

    return { success: true, user: data.user };
  },

  async resendOtp(email: string, type: 'signup' | 'email_change' = 'signup') {
    if (!email) {
      console.warn('[authService] resendOtp: Email is required');
      return { success: false, error: "L'adresse email est requise." };
    }

    const { error } = await supabase.auth.resend({
      email: email.trim(),
      type,
    });

    if (error) {
      console.error('[authService] Error resending OTP:', error.message);
      return { success: false, error: translateError(error.message) };
    }

    return { success: true };
  },

  async verifyOtp(email: string, token: string, type: 'signup' | 'recovery' = 'signup') {
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token,
      type,
    });

    if (error) {
      return { success: false, error: translateError(error.message) };
    }

    if (data.session) {
      useAuthStore.getState().setSession(data.session);
    }
    
    return { success: true, data };
  },

  async updateProfile(updates: { 
    firstName?: string; 
    lastName?: string; 
    avatarUrl?: string; 
    gender?: 'M' | 'F' | 'X'; 
  }) {
    const { data, error } = await supabase.auth.updateUser({
      data: updates,
    });

    if (error) {
      return { success: false, error: translateError(error.message) };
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
          gender: updates.gender ?? currentProfile.gender,
        });
      }
    }

    return { success: true, user: data.user };
  },

  async uploadAvatar(userId: string, uri: string) {
    try {
      const extension = uri.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = `image/${extension === 'jpg' ? 'jpeg' : extension}`;
      const filePath = `${userId}/${Date.now()}.${extension}`;

      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();

      const { error } = await supabase.storage
        .from('avatars')
        .upload(filePath, arrayBuffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      return { success: true, publicUrl };
    } catch (error: any) {
      console.error('[authService] uploadAvatar error:', error.message);
      return { success: false, error: error.message };
    }
  },

  async fetchProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .limit(1)
      .maybeSingle();

    if (error) {
      console.warn('[authService] Error fetching profile:', error.message);
      return { success: false, error: error.message };
    }

    if (data) {
      useAuthStore.getState().setProfile(data as Profile);
    }

    return { success: true, data };
  },
};
