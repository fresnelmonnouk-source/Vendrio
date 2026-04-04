export interface CopilotHistory {
  id: string;
  userId: string;
  voyageId?: string;
  sourceText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  type: 'voice' | 'vision' | 'text';
  timestamp: string;
}

export interface VisaRule {
  id: string; // Code ISO du pays
  countryName: string;
  visaRequired: boolean;
  visaType: 'none' | 'eta' | 'evisa' | 'embassy' | 'on_arrival';
  validityMonthsReq: number; // e.g., 6 months
  notes?: string;
  updatedAt: string;
}

export interface PassportScanResult {
  valid: boolean;
  documentNumber: string;
  firstName: string;
  lastName: string;
  expirationDate: string;
  nationality: string;
  visaRule?: VisaRule;
  alerts: string[];
}
