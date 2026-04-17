import { supabase } from './supabase';

const UNSPLASH_ACCESS_KEY = process.env.EXPO_PUBLIC_UNSPLASH_ACCESS_KEY || '';

export interface UnsplashPhoto {
  id: string;
  urls: {
    regular: string;
    small: string;
    thumb: string;
  };
  user: {
    name: string;
    links: {
      html: string;
    };
  };
}

export const unsplashService = {
  /**
   * Recherche des photos pour une destination spécifique
   * @param query - La destination (ex: "Japon", "Paris")
   * @returns Liste de photos Unsplash
   */
  searchDestinationPhotos: async (query: string): Promise<UnsplashPhoto[]> => {
    if (!UNSPLASH_ACCESS_KEY) {
      console.warn('[Unsplash] Access Key manquante. Utilisation des mocks.');
      return [];
    }

    try {
      const response = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=10&orientation=landscape&client_id=${UNSPLASH_ACCESS_KEY}`
      );

      if (!response.ok) {
        throw new Error(`Unsplash API Error: ${response.status}`);
      }

      const data = await response.json();
      return data.results;
    } catch (error) {
      console.error('[Unsplash] Erreur de recherche :', error);
      return [];
    }
  },

  /**
   * Récupère une photo aléatoire pour illustrer une destination "Tendance"
   */
  getRandomTrendingPhoto: async (category: string): Promise<string | null> => {
    if (!UNSPLASH_ACCESS_KEY) return null;

    try {
      const response = await fetch(
        `https://api.unsplash.com/photos/random?query=${encodeURIComponent(category)}&orientation=landscape&client_id=${UNSPLASH_ACCESS_KEY}`
      );

      if (!response.ok) return null;
      const data = await response.json();
      return data.urls.regular;
    } catch {
      return null;
    }
  }
};
