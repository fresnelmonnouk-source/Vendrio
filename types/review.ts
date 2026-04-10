// ─────────────────────────────────────────────────────────────
// types/review.ts — TravelFlow AI V1.0
// Types pour les avis PostTrip (NPS + témoignage)
// ─────────────────────────────────────────────────────────────

export type NpsScore = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface Review {
  id: string;
  voyageId: string;
  userId: string;

  // NPS
  npsScore: NpsScore;

  // Témoignage
  testimonial: string;           // Texte brut saisi par l'utilisateur
  testimonialAi: string | null;  // Reformulation Claude (optionnelle)
  isAiReformulated: boolean;

  // Évaluations détaillées
  ratings: ReviewRatings;

  // Photos partagées (Supabase Storage URLs)
  photoUrls: string[];

  // État de publication
  isPublished: boolean;
  publishedAt: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface ReviewRatings {
  programme: 1 | 2 | 3 | 4 | 5;    // Qualité du programme IA
  hebergements: 1 | 2 | 3 | 4 | 5; // Hébergements recommandés
  rapport_qualite: 1 | 2 | 3 | 4 | 5; // Rapport qualité/prix
}

export interface ReviewDraft {
  voyageId: string;
  npsScore: NpsScore | null;
  testimonial: string;
  ratings: Partial<ReviewRatings>;
  step: 'nps' | 'ratings' | 'testimonial' | 'photos' | 'done';
}
