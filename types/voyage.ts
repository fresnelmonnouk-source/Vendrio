export type VoyageStatus = 'draft' | 'preparing' | 'active' | 'completed' | 'cancelled';

export interface Voyage {
  id: string; // uuid
  userId: string; // references users.id
  title: string;
  destination: string;
  startDate: string; // ISO Date
  endDate: string; // ISO Date
  status: VoyageStatus;
  travelerCount: number;
  budget: 'budget' | 'standard' | 'premium' | 'luxury';
  voyageType: 'solo' | 'couple' | 'family' | 'friends';
  imageUrl?: string;
  nps?: number | null;
  countries?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  voyageId: string;
  title: string;
  isCompleted: boolean;
  category: 'documents' | 'packing' | 'todo';
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  id: string;
  voyageId: string;
  title: string;
  fileUrl: string; // Supabase storage URL
  type: 'ticket' | 'reservation' | 'passport' | 'other';
  uploadedAt: string;
}
