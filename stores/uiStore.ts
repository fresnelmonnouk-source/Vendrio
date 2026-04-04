import { create } from 'zustand';

interface UiState {
  isLoading: boolean;
  modaleActive: boolean;
  erreurGlobale: string | null;
  toastMessage: string | null;
  setLoading: (loading: boolean) => void;
  setModal: (active: boolean) => void;
  setError: (error: string | null) => void;
  setToast: (toast: string | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isLoading: false,
  modaleActive: false,
  erreurGlobale: null,
  toastMessage: null,
  setLoading: (loading) => set({ isLoading: loading }),
  setModal: (active) => set({ modaleActive: active }),
  setError: (error) => set({ erreurGlobale: error }),
  setToast: (toast) => set({ toastMessage: toast }),
}));
