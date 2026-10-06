import { Programme, ProgrammeDay } from '../types/programme';
import { supabase } from './supabase';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

function mapAnswers(answers: Record<string, any>) {
  const dureMap: Record<string, number> = {
    '1 semaine': 7,
    '10 jours': 10,
    '2 semaines': 14,
    'Plus': 21,
  };

  const compositionMap: Record<string, number> = {
    'Seul(e)': 1,
    'En couple': 2,
    'En famille': 4,
    'Entre amis': 4,
  };

  return {
    destination: answers.destination || 'Surprise',
    nb_jours: dureMap[answers.duree] ?? parseInt(answers.duree) ?? 7,
    nb_voyageurs: compositionMap[answers.composition] ?? 2,
    budget: answers.budget || '2 000-4 000€',
    type_voyage: answers.experience || 'Tout mélanger',
    contraintes: Array.isArray(answers.contraintes) ? answers.contraintes : [answers.contraintes || 'Aucune'],
  };
}

function mapBudget(budget: string): 'budget' | 'standard' | 'premium' | 'luxury' {
  if (budget === '< 2 000€') return 'budget';
  if (budget === '4 000-7 000€') return 'premium';
  if (budget === '+ 7 000€') return 'luxury';
  return 'standard';
}

function mapVoyageType(composition: string): 'solo' | 'couple' | 'family' | 'friends' {
  if (composition === 'Seul(e)') return 'solo';
  if (composition === 'En couple') return 'couple';
  if (composition === 'En famille') return 'family';
  if (composition === 'Entre amis') return 'friends';
  return 'solo';
}

export const claudeService = {
  generateProgramme: async (
    answers: Record<string, any>,
  ): Promise<{ data?: Programme; days?: ProgrammeDay[]; error?: string }> => {
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token || SUPABASE_ANON_KEY;
      const userId = session.data.session?.user?.id;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 70_000);

      let res: Response;
      try {
        res = await fetch(`${SUPABASE_URL}/functions/v1/generate-programme`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(mapAnswers(answers)),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      const text = await res.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        return { error: `Réponse invalide du serveur : ${text.slice(0, 100)}` };
      }

      if (!res.ok) {
        if (data.error_code === 'QUOTA_EXCEEDED') return { error: 'quota' };
        return { error: data.error || data.message || `Erreur ${res.status}` };
      }
      if (!data.jours) return { error: "La réponse de l'IA ne contient pas de programme" };

      const mapped = mapAnswers(answers);
      const startDate = new Date().toISOString().split('T')[0];
      const endDate = new Date(Date.now() + mapped.nb_jours * 86400000).toISOString().split('T')[0];

      // Sauvegarde en base si l'utilisateur est connecté
      if (userId) {
        const { data: voyageRow, error: voyageErr } = await supabase
          .from('voyages')
          .insert({
            userId,
            title: `${mapped.destination} — ${mapped.nb_jours}j`,
            destination: mapped.destination,
            startDate,
            endDate,
            status: 'preparing',
            travelerCount: mapped.nb_voyageurs,
            budget: mapBudget(answers.budget),
            voyageType: mapVoyageType(answers.composition),
          })
          .select('id')
          .single();

        if (!voyageErr && voyageRow) {
          const { data: progRow, error: progErr } = await supabase
            .from('programmes')
            .insert({
              voyageId: voyageRow.id,
              isGenerated: true,
              totalBudgetApprox: data.budget_total?.montant ?? 0,
              generalTips: data.conseils_generaux ?? [],
            })
            .select('id')
            .single();

          if (!progErr && progRow) {
            const daysToInsert = data.jours.map((jour: any, index: number) => ({
              programmeId: progRow.id,
              dayNumber: jour.numero ?? index + 1,
              city: jour.ville ?? '',
              title: jour.titre ?? '',
              date: new Date(Date.now() + index * 86400000).toISOString().split('T')[0],
              activities: jour.activites ?? [],
              accommodation: jour.accommodation ?? null,
              restaurants: jour.restaurants ?? [],
              dailyBudgetApprox: jour.dailyBudgetApprox ?? 0,
              iaNotes: jour.iaNotes ?? '',
              photoSuggestionUrl: jour.photoSuggestionUrl || null,
            }));

            await supabase.from('programme_days').insert(daysToInsert);

            const programme: Programme = {
              id: progRow.id,
              voyageId: voyageRow.id,
              isGenerated: true,
              totalBudgetApprox: data.budget_total?.montant ?? 0,
              generalTips: data.conseils_generaux ?? [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };

            const days: ProgrammeDay[] = data.jours.map((jour: any, index: number) => ({
              id: `day-${progRow.id}-${index}`,
              programmeId: progRow.id,
              dayNumber: jour.numero ?? index + 1,
              city: jour.ville ?? '',
              title: jour.titre ?? '',
              date: new Date(Date.now() + index * 86400000).toISOString(),
              activities: jour.activites ?? [],
              accommodation: jour.accommodation ?? null,
              restaurants: jour.restaurants ?? [],
              dailyBudgetApprox: jour.dailyBudgetApprox ?? 0,
              iaNotes: jour.iaNotes ?? '',
              photoSuggestionUrl: jour.photoSuggestionUrl || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=500&q=80',
            }));

            return { data: programme, days };
          }
        }
      }

      // Fallback sans auth ou erreur DB : données en mémoire uniquement
      const progId = `prog-${Date.now()}`;

      const programme: Programme = {
        id: progId,
        voyageId: `v-${Date.now()}`,
        isGenerated: true,
        totalBudgetApprox: data.budget_total?.montant ?? 0,
        generalTips: data.conseils_generaux ?? [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const days: ProgrammeDay[] = data.jours.map((jour: any, index: number) => ({
        id: `day-${progId}-${index}`,
        programmeId: progId,
        dayNumber: jour.numero ?? index + 1,
        city: jour.ville ?? '',
        title: jour.titre ?? '',
        date: new Date(Date.now() + index * 86400000).toISOString(),
        activities: jour.activites ?? [],
        accommodation: jour.accommodation ?? null,
        restaurants: jour.restaurants ?? [],
        dailyBudgetApprox: jour.dailyBudgetApprox ?? 0,
        iaNotes: jour.iaNotes ?? '',
        photoSuggestionUrl: jour.photoSuggestionUrl || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=500&q=80',
      }));

      return { data: programme, days };
    } catch (err: any) {
      const isAbort = err?.name === 'AbortError';
      return {
        error: isAbort
          ? 'timeout'
          : err.message || 'Erreur lors de la génération',
      };
    }
  },
};
