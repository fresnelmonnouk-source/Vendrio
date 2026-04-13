// ─────────────────────────────────────────────────────────────
// services/passportService.ts — TravelFlow AI V1.0
// Service de scan et vérification passeport
// En V1 : mock data → à connecter à Edge Function verify-passport en S8 prod
// ─────────────────────────────────────────────────────────────

import { PassportData, PassportScanResult, PassportAlert } from '../types/passport';

// ─── Helpers ─────────────────────────────────────────────────

const getMonthsUntil = (dateString: string): number => {
  const target = new Date(dateString);
  const now = new Date();
  return (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
};

const buildAlerts = (
  expiryDate: string,
  returnDate: string,
  visaRequired: boolean,
  visaType: string | null,
): PassportAlert[] => {
  const alerts: PassportAlert[] = [];
  const monthsToExpiry = getMonthsUntil(expiryDate);
  const returnDateObj = new Date(returnDate);
  const expiryDateObj = new Date(expiryDate);

  // Alerte expiration < 6 mois après retour
  const sixMonthsAfterReturn = new Date(returnDateObj);
  sixMonthsAfterReturn.setMonth(sixMonthsAfterReturn.getMonth() + 6);

  if (expiryDateObj < sixMonthsAfterReturn) {
    alerts.push({
      type: 'validity_insufficient',
      severity: 'critical',
      message:
        'Votre passeport expire dans moins de 6 mois après votre retour. Renouvelez-le avant le voyage.',
      actionLabel: 'Informations renouvellement',
    });
  } else if (monthsToExpiry < 12) {
    alerts.push({
      type: 'expiry',
      severity: 'warning',
      message: `Votre passeport expire dans ${monthsToExpiry} mois. Vérifiez les exigences de votre destination.`,
    });
  }

  // Alerte visa requis
  if (visaRequired) {
    alerts.push({
      type: 'visa_required',
      severity: 'warning',
      message: `Un visa ${visaType || ''} est requis pour cette destination. Faites la demande dès maintenant.`,
      actionLabel: 'Comment obtenir le visa',
    });
  }

  return alerts;
};

// ─── Service ─────────────────────────────────────────────────

export const passportService = {
  /**
   * Simule le scan d'un passeport (OCR MRZ).
   * En production : appel Edge Function verify-passport → Google Cloud Vision.
   */
  scanPassport: async (
    imageBase64: string,
    voyageId: string,
    destination: string,
    returnDate: string,
  ): Promise<PassportScanResult> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Mock data basé sur le compte de test standardisé (Marie Chen)
        const expiryDate = '2030-09-15';
        const visaRequired = destination.toLowerCase().includes('japon') ? false : false;
        const visaType = null;

        const alerts = buildAlerts(expiryDate, returnDate, visaRequired, visaType);

        const mockPassport: PassportData = {
          id: 'passport-' + Date.now(),
          voyageId,
          userId: 'user-test',
          lastName: 'CHEN',
          firstName: 'MARIE',
          passportNumber: 'FR123456789',
          nationality: 'FRA',
          birthDate: '1990-06-15',
          expiryDate,
          gender: 'F',
          isValid: true,
          isExpirySufficient: alerts.every((a) => a.type !== 'validity_insufficient'),
          visaRequired,
          visaType,
          alerts,
          scannedAt: new Date().toISOString(),
          imageUrl: null,
        };

        resolve({ success: true, data: mockPassport });
      }, 2500); // Simule la latence OCR
    });
  },

  /**
   * Récupère les données passeport stockées pour un voyage.
   */
  getPassportForVoyage: async (
    voyageId: string,
  ): Promise<{ data?: PassportData; error?: string }> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Mock : passeport déjà scanné pour le voyage test
        const expiryDate = '2030-09-15';
        const returnDate = '2026-06-26';
        const visaRequired = false;
        const alerts = buildAlerts(expiryDate, returnDate, visaRequired, null);

        resolve({
          data: {
            id: 'passport-001',
            voyageId,
            userId: 'user-test',
            lastName: 'CHEN',
            firstName: 'MARIE',
            passportNumber: 'FR123456789',
            nationality: 'FRA',
            birthDate: '1990-06-15',
            expiryDate,
            gender: 'F',
            isValid: true,
            isExpirySufficient: true,
            visaRequired: false,
            visaType: null,
            alerts:
              alerts.length > 0
                ? alerts
                : [
                    {
                      type: 'info',
                      severity: 'info',
                      message:
                        'Passeport valide pour le Japon. Aucun visa requis pour les ressortissants français.',
                    },
                  ],
            scannedAt: '2026-04-10T10:00:00.000Z',
            imageUrl: null,
          },
        });
      }, 500);
    });
  },
};
