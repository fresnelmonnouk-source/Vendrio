import { create } from 'zustand';
import { User, Profile, Companion } from '../types/user';

interface AuthState {
  user: User | null;
  profile: Profile | null;
  session: any | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  setSession: (session: any | null) => void;
  setUser: (user: User | null) => void;
  setProfile: (profile: Profile | null) => void;
  setIsLoading: (isLoading: boolean) => void;
  pendingCompanions: Companion[];
  setPendingCompanions: (companions: Companion[]) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  session: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
  pendingCompanions: [],

  setSession: (session) =>
    set({
      session,
      token: session?.access_token || null,
      refreshToken: session?.refresh_token || null,
      isAuthenticated: !!session,
    }),
  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  setIsLoading: (isLoading) => set({ isLoading }),
  logout: () =>
    set({
      user: null,
      profile: null,
      session: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      pendingCompanions: [],
    }),
  setPendingCompanions: (companions) => set({ pendingCompanions: companions }),
}));
