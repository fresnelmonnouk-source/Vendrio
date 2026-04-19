export type NpsScore = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type BestSeason = 'printemps' | 'ete' | 'automne' | 'hiver' | 'toute_annee';

export interface ReviewRatings {
  programme?:      1 | 2 | 3 | 4 | 5;
  hebergement?:    1 | 2 | 3 | 4 | 5;
  transport?:      1 | 2 | 3 | 4 | 5;
  securite?:       1 | 2 | 3 | 4 | 5;
  rapport_qualite?: 1 | 2 | 3 | 4 | 5;
}

export interface ReviewDraft {
  voyageId:        string;
  destination:     string;
  countries:       string[];
  travelMonth:     number | null;
  travelYear:      number | null;
  durationDays:    number | null;
  travelerCount:   number | null;
  voyageType:      string | null;

  npsScore:        NpsScore | null;
  ratings:         ReviewRatings;

  budgetEstime:    number | null;
  budgetReel:      number | null;
  budgetCurrency:  string;

  topPlaces:       string[];
  flops:           string[];
  hiddenGems:      string[];
  practicalTips:   string;
  bestSeason:      BestSeason | null;
  wouldReturn:     boolean | null;

  testimonial:     string;
}

export interface TravelReview {
  id:              string;
  voyageId:        string | null;
  userId:          string;
  destination:     string;
  countries:       string[];
  travelMonth:     number | null;
  travelYear:      number | null;
  durationDays:    number | null;
  travelerCount:   number | null;
  voyageType:      string | null;
  npsScore:        NpsScore;
  ratingProgramme:     number | null;
  ratingHebergement:   number | null;
  ratingTransport:     number | null;
  ratingSecurite:      number | null;
  ratingRapportQualite: number | null;
  budgetEstime:    number | null;
  budgetReel:      number | null;
  budgetCurrency:  string;
  budgetParJour:   number | null;
  topPlaces:       string[];
  flops:           string[];
  hiddenGems:      string[];
  practicalTips:   string | null;
  bestSeason:      BestSeason | null;
  wouldReturn:     boolean | null;
  testimonial:     string | null;
  testimonialAi:   string | null;
  isAiReformulated: boolean;
  isPublished:     boolean;
  publishedAt:     string | null;
  createdAt:       string;
}
