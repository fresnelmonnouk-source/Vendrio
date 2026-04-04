export interface User {
  id: string; // uuid
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  id: string; // references users.id
  firstName: string; // Prénom : Marie
  lastName: string;  // Nom : Chen
  avatarUrl: string | null;
  copilotName: string; // Défaut : KIKO
  preferences: {
    language: string;
    currency: string;
    pushPretrip: boolean;
    pushPosttrip: boolean;
  };
  createdAt: string;
  updatedAt: string;
}
