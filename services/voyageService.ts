import { Voyage } from '../types/voyage';

// Mock data pour la V1.0 (Phase 2 - S5)
const mockVoyages: Voyage[] = [
  {
    id: '1',
    userId: 'user1',
    title: 'Japon Authentique',
    destination: 'Japon',
    startDate: new Date(Date.now() + 23 * 24 * 60 * 60 * 1000).toISOString(), // J-23
    endDate: new Date(Date.now() + 37 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'preparing',
    travelerCount: 2,
    budget: 'standard',
    voyageType: 'couple',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    userId: 'user1',
    title: 'Bali Spirituel',
    destination: 'Bali · Indonésie',
    startDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'completed',
    travelerCount: 1,
    budget: 'budget',
    voyageType: 'solo',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const voyageService = {
  getVoyages: async (): Promise<{ data: Voyage[] | null; error: any }> => {
    // Simuler un appel réseau
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: mockVoyages, error: null });
      }, 500);
    });
  },

  getVoyageActif: async (): Promise<{ data: Voyage | null; error: any }> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const actif =
          mockVoyages.find((v) => v.status === 'preparing' || v.status === 'active') || null;
        resolve({ data: actif, error: null });
      }, 500);
    });
  },
};
