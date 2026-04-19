export interface User {
  id: string; // uuid
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  id: string; // references users.id
  firstName: string; // Prénom : Marie
  lastName: string; // Nom : Chen
  avatarUrl: string | null;
  copilotName: string; // Défaut : KIKO
  role: string; // Défaut : traveler
  phone?: string;
  dateOfBirth?: string; // Format YYYY-MM-DD
  nationality?: string; // code ISO
  consentPassport: boolean;
  consentDate?: string;
  gender?: 'M' | 'F' | 'X';
  preferences: {
    language: string;
    currency: string;
    pushPretrip: boolean;
    pushPosttrip: boolean;
  };
  travelPreferences: {
    preferredClass?: 'economy' | 'premium_economy' | 'business' | 'first';
    dietaryRequirements?: string;
    travelStyles?: string[];
    specialRequests?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export type Relationship = 'spouse' | 'child' | 'other';

export interface Companion {
  firstName: string;
  lastName: string;
  dateOfBirth: string; // DD/MM/YYYY saisi
  relationship: Relationship;
  gender: 'M' | 'F' | 'X';
}
