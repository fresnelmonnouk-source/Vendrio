import { create } from 'zustand';
import { Voyage } from '../types/voyage';
import { voyageService } from '../services/voyageService';

interface VoyageState {
  voyages: Voyage[];
  voyageActif: Voyage | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchVoyages: () => Promise<void>;
  fetchVoyageActif: () => Promise<void>;
  deleteVoyage: (id: string) => Promise<void>;
  setVoyages: (voyages: Voyage[]) => void;
  setVoyageActif: (voyage: Voyage | null) => void;
}

export const useVoyageStore = create<VoyageState>((set) => ({
  voyages: [],
  voyageActif: null,
  isLoading: false,
  error: null,

  fetchVoyages: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await voyageService.getVoyages();
      if (error) throw new Error(error.message || 'Erreur lors de la récupération des voyages');
      if (data) {
        set({ voyages: data });
      }
    } catch (err: any) {
      set({ error: err.message });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchVoyageActif: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await voyageService.getVoyageActif();
      if (error) throw new Error(error.message || 'Erreur lors de la récupération du voyage actif');
      set({ voyageActif: data });
    } catch (err: any) {
      set({ error: err.message });
    } finally {
      set({ isLoading: false });
    }
  },

  deleteVoyage: async (id: string) => {
    const { error } = await voyageService.deleteVoyage(id);
    if (!error) {
      set((state) => ({ voyages: state.voyages.filter((v) => v.id !== id) }));
    }
  },

  setVoyages: (voyages) => set({ voyages }),
  setVoyageActif: (voyage) => set({ voyageActif: voyage }),
}));
