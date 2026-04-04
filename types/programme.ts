export interface Programme {
  id: string;
  voyageId: string;
  isGenerated: boolean;
  totalBudgetApprox?: number;
  generalTips?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProgrammeDay {
  id: string;
  programmeId: string;
  dayNumber: number;
  city: string;
  title: string;
  date: string; // ISO date
  activities: Activity[];
  accommodation?: Accommodation;
  restaurants: Restaurant[];
  dailyBudgetApprox: number;
  iaNotes: string;
  photoSuggestionUrl?: string; // Optionnel
}

export interface Activity {
  title: string;
  timeEstimate: string; // e.g. "10:00 - 12:30"
  description: string;
  location: string;
  bookingRequired: boolean;
  priceApprox?: number;
}

export interface Accommodation {
  name: string;
  address: string;
  checkInTime: string;
  checkOutTime: string;
  description?: string;
}

export interface Restaurant {
  name: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  budgetCategory: '$' | '$$' | '$$$' | '$$$$';
  cuisineType: string;
  address: string;
  mustTry?: string;
}
