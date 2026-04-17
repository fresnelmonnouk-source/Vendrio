import { Programme, ProgrammeDay } from '../types/programme';
import { supabase } from './supabase';

export const claudeService = {
  generateProgramme: async (
    answers: Record<string, any>,
  ): Promise<{ data?: Programme; days?: ProgrammeDay[]; error?: string }> => {
    console.log('[ClaudeService] Démarrage génération avec Supabase Edge Function:', answers);
    try {
      const { data, error } = await supabase.functions.invoke('generate-programme', {
        body: answers,
      });

      if (error) {
        console.error('[ClaudeService] Erreur Supabase Functions:', error);
        return { error: error.message };
      }

      if (!data || !data.jours) {
        console.error('[ClaudeService] Réponse invalide:', data);
        return { error: "La réponse de l'IA est invalide" };
      }

      const progId = 'prog-' + Date.now();
      
      const programme: Programme = {
        id: progId,
        voyageId: 'v-' + Date.now(),
        isGenerated: true,
        totalBudgetApprox: data.budget_total?.montant || 0,
        generalTips: data.conseils_generaux || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const days: ProgrammeDay[] = data.jours.map((jour: any, index: number) => ({
        id: `day-${progId}-${index}`,
        programmeId: progId,
        dayNumber: jour.numero || index + 1,
        city: jour.ville,
        title: jour.titre,
        date: new Date().toISOString(), // L'application gérera les dates réelles
        activities: jour.activites || [],
        accommodation: jour.accommodation,
        restaurants: jour.restaurants || [],
        dailyBudgetApprox: jour.dailyBudgetApprox || 0,
        iaNotes: jour.iaNotes || "",
        photoSuggestionUrl: jour.photoSuggestionUrl || "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=500&q=80",
      }));

      return { data: programme, days };
    } catch (err: any) {
      console.error('[ClaudeService] Exception appel Edge Function:', err);
      return { error: err.message || "Une erreur est survenue lors de la génération." };
    }
  },
};
