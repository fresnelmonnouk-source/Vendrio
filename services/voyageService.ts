import { Voyage } from '../types/voyage';
import { supabase } from './supabase';



export const voyageService = {
  getVoyages: async (): Promise<{ data: Voyage[] | null; error: any }> => {
    try {
      const { data, error } = await supabase
        .from('voyages')
        .select('*')
        .order('startDate', { ascending: false });
      
      return { data, error };
    } catch (error: any) {
      return { data: null, error };
    }
  },

  getVoyageActif: async (): Promise<{ data: Voyage | null; error: any }> => {
    try {
      const { data, error } = await supabase
        .from('voyages')
        .select('*')
        .or('status.eq.preparing,status.eq.active')
        .order('startDate', { ascending: true })
        .limit(1)
        .maybeSingle();

      return { data, error };
    } catch (error: any) {
      return { data: null, error };
    }
  },

  deleteVoyage: async (id: string): Promise<{ error: any }> => {
    try {
      const { error } = await supabase.from('voyages').delete().eq('id', id);
      return { error };
    } catch (error: any) {
      return { error };
    }
  },
};
