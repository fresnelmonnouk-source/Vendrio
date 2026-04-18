import { supabase } from './supabase';

export interface ExplorerDestination {
  id: string;
  name: string;
  category: string;
  imageUrl: string;
  description: string;
  budgetLevel: '$' | '$$' | '$$$';
  bestTime: string;
  duration: string;
  experiences: string[];
  isFavorite?: boolean;
}

export const explorerService = {
  async getAllDestinations(): Promise<{ data?: ExplorerDestination[]; error?: string }> {
    try {
      // Récupérer les destinations
      const { data: dests, error: destError } = await supabase
        .from('explorer_destinations')
        .select('*')
        .order('createdAt', { ascending: false });

      if (destError) throw destError;

      // Récupérer les favoris de l'utilisateur actuel
      const { data: { user } } = await supabase.auth.getUser();
      let favoriteIds: string[] = [];
      
      if (user) {
        const { data: favs } = await supabase
          .from('user_favorites')
          .select('destId')
          .eq('userId', user.id);
        
        favoriteIds = favs?.map(f => f.destId) || [];
      }

      // Fusionner les données
      const destinations: ExplorerDestination[] = (dests || []).map(d => ({
        ...d,
        isFavorite: favoriteIds.includes(d.id)
      }));

      return { data: destinations };
    } catch (err: any) {
      console.error('[ExplorerService] Error fetching destinations:', err);
      return { error: err.message };
    }
  },

  async getDestinationById(id: string): Promise<{ data?: ExplorerDestination; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('explorer_destinations')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;

      // Vérifier si c'est un favori
      const { data: { user } } = await supabase.auth.getUser();
      let isFavorite = false;
      if (user) {
        const { data: fav } = await supabase
          .from('user_favorites')
          .select('id')
          .eq('userId', user.id)
          .eq('destId', id)
          .maybeSingle();
        isFavorite = !!fav;
      }

      return { data: { ...data, isFavorite } };
    } catch (err: any) {
      return { error: err.message };
    }
  },

  async toggleFavorite(destId: string): Promise<{ success: boolean; isFavorite?: boolean; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilisateur non connecté');

      // Vérifier si déjà favori
      const { data: existing } = await supabase
        .from('user_favorites')
        .select('id')
        .eq('userId', user.id)
        .eq('destId', destId)
        .maybeSingle();

      if (existing) {
        // Supprimer
        await supabase.from('user_favorites').delete().eq('id', existing.id);
        return { success: true, isFavorite: false };
      } else {
        // Ajouter
        await supabase.from('user_favorites').insert({
          userId: user.id,
          destId: destId
        });
        return { success: true, isFavorite: true };
      }
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
};
