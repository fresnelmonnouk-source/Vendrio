// ─────────────────────────────────────────────────────────────
// types/passport.ts — TravelFlow AI V1.0
// Types pour le scan et la vérification des passeports
// ─────────────────────────────────────────────────────────────

export interface PassportData {
  id: string;
  voyageId: string;
  userId: string;

  // Données MRZ extraites
  lastName: string;
  firstName: string;
  passportNumber: string;
  nationality: string;
  birthDate: string;     // ISO Date
  expiryDate: string;    // ISO Date
  gender: 'M' | 'F' | 'X';

  // Alertes et validité
  isValid: boolean;
  isExpirySufficient: boolean; // 6 mois après date retour
  visaRequired: boolean;
  visaType: string | null;
  alerts: PassportAlert[];

  // Méta
  scannedAt: string;
  imageUrl: string | null; // Supabase Storage URL
}

export interface PassportAlert {
  type: 'expiry' | 'visa_required' | 'validity_insufficient' | 'info';
  severity: 'critical' | 'warning' | 'info';
  message: string;
  actionLabel?: string;
}

export interface PassportScanResult {
  success: boolean;
  data?: PassportData;
  error?: string;
}

export interface VisaRule {
  id: string;
  nationalityCode: string;   // ISO 3166-1 alpha-2
  destinationCode: string;   // ISO 3166-1 alpha-2
  visaRequired: boolean;
  visaType: 'tourist' | 'business' | 'e-visa' | 'on-arrival' | 'free' | null;
  maxStayDays: number | null;
  notes: string | null;
}
