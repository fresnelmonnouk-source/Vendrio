// ─────────────────────────────────────────────────────────────
// services/passportService.ts — TravelFlow AI V1.0
// Service de scan et vérification passeport
// Sécurité renforcée : rate limiting, doublons, ownership
// ─────────────────────────────────────────────────────────────

import { PassportData, PassportScanResult, PassportAlert } from '../types/passport';
import { supabase, ensureSession } from './supabase';

export type OwnerType = 'self' | 'spouse' | 'child' | 'other';

export interface TravelCompanion {
  id: string;
  userId: string;
  relationship: 'spouse' | 'child' | 'other';
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  gender?: 'M' | 'F' | 'X';
  consentDeclared: boolean;
  createdAt: string;
}

// ─── Helpers ─────────────────────────────────────────────────

const getMonthsUntil = (dateString: string): number => {
  const target = new Date(dateString);
  const now    = new Date();
  return (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
};

const buildLocalAlerts = (
  expiryDate: string,
  returnDate: string,
  visaRequired: boolean,
  visaType: string | null,
): PassportAlert[] => {
  const alerts: PassportAlert[] = [];
  const monthsToExpiry    = getMonthsUntil(expiryDate);
  const returnDateObj     = new Date(returnDate);
  const expiryDateObj     = new Date(expiryDate);
  const sixMonthsAfterReturn = new Date(returnDateObj);
  sixMonthsAfterReturn.setMonth(sixMonthsAfterReturn.getMonth() + 6);

  if (expiryDateObj < sixMonthsAfterReturn) {
    alerts.push({
      type: 'validity_insufficient',
      severity: 'critical',
      message: 'Le passeport expire dans moins de 6 mois après le retour. Un renouvellement est nécessaire avant le voyage.',
      actionLabel: 'Informations renouvellement',
    });
  } else if (monthsToExpiry < 12) {
    alerts.push({
      type: 'expiry',
      severity: 'warning',
      message: `Le passeport expire dans ${monthsToExpiry} mois. Vérifiez les exigences de la destination.`,
    });
  }

  if (visaRequired) {
    alerts.push({
      type: 'visa_required',
      severity: 'warning',
      message: `Un visa ${visaType || ''} est requis pour cette destination.`,
      actionLabel: 'Comment obtenir le visa',
    });
  }

  return alerts;
};

// ─── Service ─────────────────────────────────────────────────

export const passportService = {
  /**
   * Scanner un passeport via Google Cloud Vision (OCR MRZ).
   * Supporte le passeport du titulaire du compte ET ceux de ses proches.
   *
   * @param imageBase64   - Image en base64
   * @param voyageId      - ID du voyage lié
   * @param destination   - Destination pour calcul visa
   * @param returnDate    - Date de retour (ISO) pour alerte 6 mois
   * @param ownerType     - 'self' | 'spouse' | 'child' | 'other'
   * @param companionId   - ID du proche si ownerType != 'self'
   * @param consentDeclared - true si l'utilisateur a coché la case
   */
  scanPassport: async (
    imageBase64: string,
    voyageId: string,
    destination: string,
    returnDate: string,
    ownerType: OwnerType = 'self',
    companionId?: string,
    consentDeclared?: boolean,
  ): Promise<PassportScanResult> => {
    try {
      const session = await ensureSession();
      const userId = session?.user?.id ?? 'unknown';

      const invokePromise = supabase.functions.invoke('verify-passport', {
        body: {
          image_base64:      imageBase64,
          destination,
          date_retour:       returnDate,
          owner_type:        ownerType,
          companion_id:      companionId ?? null,
          consent_declared:  consentDeclared ?? (ownerType === 'self'),
          userId,
        },
      });
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Délai dépassé (60s). Vérifiez votre connexion et réessayez.')), 60_000)
      );
      const { data, error } = await Promise.race([invokePromise, timeoutPromise]);

      if (error) {
        // Tenter de récupérer le message d'erreur JSON renvoyé par l'Edge Function
        let errorMessage = error.message;
        try {
          // Si Supabase renvoie un objet avec un champ error dans les données (ou si c'est déjà destructuré)
          const dataError = (data as any)?.error;
          if (dataError) errorMessage = dataError;
        } catch (e) {
          // On garde error.message par défaut
        }

        const errCode = (data as any)?.error_code;
        if (errCode === 'RATE_LIMIT_EXCEEDED')         return { success: false, error: errorMessage || 'rate_limit' };
        if (errCode === 'PASSPORT_ALREADY_REGISTERED') return { success: false, error: errorMessage || 'duplicate_passport' };
        if (errCode === 'CONSENT_REQUIRED')            return { success: false, error: errorMessage || 'consent_required' };
        
        throw new Error(errorMessage);
      }

      const expiryDate = data.date_expiration || '2030-01-01';
      const serverAlertes: string[] = data.alertes || [];
      const alerts: PassportAlert[] = serverAlertes.map((msg: string) => ({
        type:     msg.includes('CRITIQUE') ? 'validity_insufficient' : msg.includes('⚠️') ? 'info' : 'expiry',
        severity: msg.includes('CRITIQUE') ? 'critical' : 'warning',
        message:  msg,
      }));

      const dateAlerts = buildLocalAlerts(expiryDate, returnDate, data.visa_requis, data.type_visa);
      const allAlerts  = [...alerts, ...dateAlerts];

      const isExpirySufficient = allAlerts.every((a) => a.type !== 'validity_insufficient');
      const scannedAt = new Date().toISOString();

      // Sauvegarder dans Supabase (upsert sur passportNumber)
      const { data: saved, error: saveError } = await supabase
        .from('passports')
        .upsert({
          voyageId,
          userId,
          lastName:           data.nom          || 'INCONNU',
          firstName:          data.prenom        || 'INCONNU',
          passportNumber:     data.numero        || 'N/A',
          nationality:        data.nationalite   || 'UNK',
          birthDate:          data.date_naissance || '1990-01-01',
          expiryDate,
          gender:             (data.sexe as 'M' | 'F' | 'X') || 'X',
          isValid:            data.valide,
          isExpirySufficient,
          visaRequired:       data.visa_requis   || false,
          visaType:           data.type_visa     || null,
          alerts:             allAlerts,
          scannedAt,
          ownerType:          ownerType,
          companionId:        companionId        || null,
          consentDeclared:    consentDeclared    ?? (ownerType === 'self'),
        }, { onConflict: 'passportNumber' })
        .select()
        .single();

      if (saveError) console.error('[PassportService] Erreur save:', saveError.message);

      const passport: PassportData = {
        id:                 saved?.id || 'passport-' + Date.now(),
        voyageId,
        userId,
        lastName:           data.nom          || 'INCONNU',
        firstName:          data.prenom        || 'INCONNU',
        passportNumber:     data.numero        || 'N/A',
        nationality:        data.nationalite   || 'UNK',
        birthDate:          data.date_naissance || '1990-01-01',
        expiryDate,
        gender:             (data.sexe as 'M' | 'F') || 'X',
        isValid:            data.valide,
        isExpirySufficient,
        visaRequired:       data.visa_requis   || false,
        visaType:           data.type_visa     || null,
        alerts:             allAlerts,
        scannedAt,
        imageUrl:           null,
      };

      return { success: true, data: passport };
    } catch (error: any) {
      console.error('[PassportService] Erreur scan:', error.message);
      return { success: false, error: error.message };
    }
  },

  /**
   * Récupère les données passeport pour un voyage.
   */
  getPassportForVoyage: async (
    voyageId: string,
  ): Promise<{ data?: PassportData; error?: string }> => {
    try {
      const { data, error } = await supabase
        .from('passports')
        .select('*')
        .eq('voyageId', voyageId)
        .eq('ownerType', 'self')  // Passeport principal du titulaire
        .maybeSingle();

      if (error) throw error;
      if (!data) return {};

      // Récupérer la date de fin du voyage pour le calcul des 6 mois
      const { data: voyage } = await supabase
        .from('voyages')
        .select('endDate')
        .eq('id', voyageId)
        .maybeSingle();

      const returnDate = voyage?.endDate || '2030-01-01';
      const dateAlerts = buildLocalAlerts(data.expiryDate, returnDate, data.visaRequired, data.visaType);

      return { data: { ...data, alerts: [...(data.alerts || []), ...dateAlerts] } };
    } catch (error: any) {
      console.error('[PassportService] Erreur get:', error.message);
      return { error: error.message };
    }
  },

  // ─── Gestion des proches ────────────────────────────────────

  /**
   * Récupère tous les proches de l'utilisateur connecté.
   */
  getCompanions: async (): Promise<{ data?: TravelCompanion[]; error?: string }> => {
    try {
      const { data, error } = await supabase
        .from('travel_companions')
        .select('*')
        .order('createdAt', { ascending: true });

      if (error) throw error;
      return { data: data as TravelCompanion[] };
    } catch (error: any) {
      return { error: error.message };
    }
  },

  /**
   * Ajouter un proche.
   */
  addCompanion: async (companion: {
    relationship: 'spouse' | 'child' | 'other';
    firstName: string;
    lastName: string;
    dateOfBirth?: string;
    gender?: 'M' | 'F' | 'X';
    consentText: string;
  }): Promise<{ data?: TravelCompanion; error?: string }> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data, error } = await supabase
        .from('travel_companions')
        .insert({
          userId:          user.id,
          relationship:    companion.relationship,
          firstName:       companion.firstName,
          lastName:        companion.lastName,
          dateOfBirth:     companion.dateOfBirth ?? null,
          gender:          companion.gender ?? null,
          consentDeclared: true,
          consentText:     companion.consentText,
          consentAt:       new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return { data: data as TravelCompanion };
    } catch (error: any) {
      return { error: error.message };
    }
  },

  /**
   * Supprimer un proche et ses passeports associés (CASCADE en DB).
   */
  removeCompanion: async (companionId: string): Promise<{ error?: string }> => {
    try {
      const { error } = await supabase
        .from('travel_companions')
        .delete()
        .eq('id', companionId);

      if (error) throw error;
      return {};
    } catch (error: any) {
      return { error: error.message };
    }
  },

  /**
   * Récupère les passeports d'un proche spécifique.
   */
  getPassportsForCompanion: async (
    companionId: string,
  ): Promise<{ data?: PassportData[]; error?: string }> => {
    try {
      const { data, error } = await supabase
        .from('passports')
        .select('*')
        .eq('companionId', companionId)
        .order('scannedAt', { ascending: false });

      if (error) throw error;
      return { data: data as PassportData[] };
    } catch (error: any) {
      return { error: error.message };
    }
  },
};
