import { supabase } from './supabase';
import { useAuthStore } from '../stores/authStore';

const translateError = (message: string): string => {
  const msg = message.toLowerCase();
  
  if (msg.includes('invalid login credentials')) {
    return "Email ou mot de passe incorrect. Veuillez vérifier vos identifiants.";
  }
  if (msg.includes('email not confirmed')) {
    return "Votre adresse email n'est pas encore confirmée. Vérifiez vos messages.";
  }
  if (msg.includes('user already registered')) {
    return "Cet email est déjà lié à un compte.";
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

  return message; // Retourne le message original si aucune correspondance n'est trouvée
};

export const authService = {
  async signInWithEmail(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return { success: false, error: translateError(error.message) };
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
      nationality?: string; // ISO 3166-1 alpha-3: 'FRA', 'MAR', 'SEN'…
    },
  ) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          firstName,
          lastName,
          role: 'traveler',
          phone: extras?.phone ?? null,
          dateOfBirth: extras?.dateOfBirth ?? null,
          nationality: extras?.nationality ?? null,
        },
      },
    });

    if (error) {
      return { success: false, error: translateError(error.message) };
    }

    if (data.user && data.user.identities && data.user.identities.length === 0) {
      return { success: false, error: "Cet email est déjà lié à un compte." };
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
      return { success: false, error: translateError(error.message) };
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
        });
      }
    }

    return { success: true, user: data.user };
  },
};
