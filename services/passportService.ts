// ─────────────────────────────────────────────────────────────
// services/passportService.ts — TravelFlow AI V1.0
// Service de scan et vérification passeport
// En V1 : mock data → à connecter à Edge Function verify-passport en S8 prod
// ─────────────────────────────────────────────────────────────

import { PassportData, PassportScanResult, PassportAlert } from '../types/passport';
import { supabase } from './supabase';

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
    try {
      const { data, error } = await supabase.functions.invoke('verify-passport', {
        body: { 
          image_base64: imageBase64,
          destination,
          date_retour: returnDate
        },
      });

      if (error) throw error;

      // Transformation des données reçues en PassportData
      const expiryDate = data.date_expiration || '2030-01-01';
      const alertsData = data.alertes || [];
      const alerts = alertsData.map((msg: string) => ({
        type: msg.includes('floue') ? 'info' : 'validity_insufficient',
        severity: 'warning',
        message: msg
      }));

      // Ajout des alertes automatiques basées sur la date
      const dateAlerts = buildAlerts(expiryDate, returnDate, data.visa_requis, data.type_visa);
      const combinedAlerts = [...alerts, ...dateAlerts];

      const passport: PassportData = {
        id: 'passport-' + Date.now(),
        voyageId,
        userId: (await supabase.auth.getUser()).data.user?.id || 'unknown',
        lastName: data.nom || 'INCONNU',
        firstName: data.prenom || 'INCONNU',
        passportNumber: data.numero || 'N/A',
        nationality: data.nationalite || 'FRA',
        birthDate: '1990-01-01', // Par défaut si non parsé
        expiryDate,
        gender: 'X',
        isValid: data.valide,
        isExpirySufficient: combinedAlerts.every((a) => a.type !== 'validity_insufficient'),
        visaRequired: data.visa_requis,
        visaType: data.type_visa,
        alerts: combinedAlerts,
        scannedAt: new Date().toISOString(),
        imageUrl: null,
      };

      return { success: true, data: passport };
    } catch (error: any) {
      console.error('[PassportService] Erreur scan:', error.message);
      return { success: false, error: error.message };
    }
  },

  /**
   * Récupère les données passeport stockées pour un voyage.
   */
  getPassportForVoyage: async (
    voyageId: string,
  ): Promise<{ data?: PassportData; error?: string }> => {
    try {
      const { data, error } = await supabase
        .from('passports')
        .select('*')
        .eq('voyageId', voyageId)
        .maybeSingle();

      if (error) throw error;
      if (!data) return { error: "Aucun passeport trouvé pour ce voyage." };

      // Reconstruire les alertes basées sur les dates actuelles
      const returnDate = data.date_retour || '2030-01-01'; // À récupérer du voyage idéalement
      const dateAlerts = buildAlerts(data.expiryDate, returnDate, data.visaRequired, data.visaType);

      return { 
        data: { 
          ...data, 
          alerts: [...(data.alerts || []), ...dateAlerts] 
        } 
      };
    } catch (error: any) {
      console.error('[PassportService] Erreur get:', error.message);
      return { error: error.message };
    }
  },
};
