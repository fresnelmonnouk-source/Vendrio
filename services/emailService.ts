// ─────────────────────────────────────────────────────────────
// services/emailService.ts — TravelFlow AI 2.0
// Les emails sont envoyés via l'Edge Function 'send-email'
// pour que la clé Resend ne soit jamais exposée côté client.
//
// SÉCURITÉ : la fonction n'accepte plus de HTML/destinataire libres. Elle envoie un
// gabarit de sa liste blanche (`welcome`, `voyage_summary`) à l'adresse e-mail du
// compte CONNECTÉ (lue dans le JWT). Une session utilisateur est donc requise.
// ─────────────────────────────────────────────────────────────

import { supabase } from './supabase';

export type EmailTemplate = 'welcome' | 'voyage_summary';

class EmailService {
  async sendTemplate(
    template: EmailTemplate,
    variables: Record<string, string>,
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: { template, variables },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  // Le paramètre `email` est conservé pour compatibilité des appelants mais IGNORÉ :
  // le destinataire est l'adresse du compte authentifié.
  async sendWelcomeEmail(_email: string, firstName: string) {
    return this.sendTemplate('welcome', { firstName });
  }

  async sendVoyageSummaryEmail(_email: string, voyageTitle: string, destination: string) {
    return this.sendTemplate('voyage_summary', { voyageTitle, destination });
  }
}

export const emailService = new EmailService();
