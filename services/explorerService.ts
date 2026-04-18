import { supabase } from './supabase';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export interface ExplorerDestination {
  id: string;
  name: string;
  country?: string;
  continent?: string;
  category: string;
  imageUrl: string;
  description: string;
  budgetLevel: '$' | '$$' | '$$$';
  bestTime: string;
  duration: string;
  experiences: string[];
  views?: number;
  programs_count?: number;
  trending_score?: number;
  isFavorite?: boolean;
}

export const explorerService = {
  // ── Trending home feed ──────────────────────────────────────────────────
  async getTrendingDestinations(): Promise<{ data?: ExplorerDestination[]; error?: string }> {
    try {
      const { data: dests, error } = await supabase
        .from('trending_destinations')
        .select('*')
        .limit(30);

      if (error) throw error;

      const favoriteIds = await explorerService._getFavoriteIds();

      return {
        data: (dests || []).map(d => ({ ...d, isFavorite: favoriteIds.includes(d.id) })),
      };
    } catch (err: any) {
      console.error('[ExplorerService] getTrendingDestinations:', err.message);
      return { error: err.message };
    }
  },

  // ── Category filter ─────────────────────────────────────────────────────
  async getAllDestinations(category?: string): Promise<{ data?: ExplorerDestination[]; error?: string }> {
    try {
      let query = supabase
        .from('trending_destinations')
        .select('*')
        .limit(60);

      if (category && category !== 'Tout') {
        query = query.eq('category', category);
      }

      const { data: dests, error } = await query;
      if (error) throw error;

      const favoriteIds = await explorerService._getFavoriteIds();

      return {
        data: (dests || []).map(d => ({ ...d, isFavorite: favoriteIds.includes(d.id) })),
      };
    } catch (err: any) {
      console.error('[ExplorerService] getAllDestinations:', err.message);
      return { error: err.message };
    }
  },

  // ── Search in DB ─────────────────────────────────────────────────────────
  async searchDestinations(query: string): Promise<{ data?: ExplorerDestination[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('explorer_destinations')
        .select('*')
        .or(`name.ilike.%${query}%,country.ilike.%${query}%`)
        .limit(15);

      if (error) throw error;
      return { data: data || [] };
    } catch (err: any) {
      return { error: err.message };
    }
  },

  // ── On-demand generation via Edge Function ────────────────────────────────
  async getOrGenerateDestination(name: string, country?: string): Promise<{ data?: ExplorerDestination; error?: string }> {
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token || SUPABASE_ANON_KEY;

      const res = await fetch(`${SUPABASE_URL}/functions/v1/destination-generator`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ name, country }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Erreur réseau' }));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      const data = await res.json();
      return { data };
    } catch (err: any) {
      console.error('[ExplorerService] getOrGenerateDestination:', err.message);
      return { error: err.message };
    }
  },

  // ── Destination detail ────────────────────────────────────────────────────
  async getDestinationById(id: string): Promise<{ data?: ExplorerDestination; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('explorer_destinations')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;

      // Track view
      explorerService._trackView(id);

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

  // ── Favorites ─────────────────────────────────────────────────────────────
  async toggleFavorite(destId: string): Promise<{ success: boolean; isFavorite?: boolean; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilisateur non connecté');

      const { data: existing } = await supabase
        .from('user_favorites')
        .select('id')
        .eq('userId', user.id)
        .eq('destId', destId)
        .maybeSingle();

      if (existing) {
        await supabase.from('user_favorites').delete().eq('id', existing.id);
        return { success: true, isFavorite: false };
      } else {
        await supabase.from('user_favorites').insert({ userId: user.id, destId });
        return { success: true, isFavorite: true };
      }
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // ── Internals ─────────────────────────────────────────────────────────────
  async _getFavoriteIds(): Promise<string[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];
    const { data: favs } = await supabase
      .from('user_favorites')
      .select('destId')
      .eq('userId', user.id);
    return favs?.map(f => f.destId) || [];
  },

  async _trackView(destId: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('destination_views').insert({ destId, userId: user.id });
    await supabase.rpc('increment_destination_views', { dest_id: destId }).maybeSingle();
  },

  // ── Appeler quand un programme est créé pour une destination ─────────────
  async recordProgramCreation(destName: string): Promise<void> {
    try {
      const { data } = await supabase
        .from('explorer_destinations')
        .select('id')
        .ilike('name', destName.trim())
        .maybeSingle();

      if (data?.id) {
        await supabase.rpc('increment_destination_programs', { dest_id: data.id });
      }
    } catch (err) {
      console.warn('[ExplorerService] recordProgramCreation:', err);
    }
  },
};
