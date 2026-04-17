// ─────────────────────────────────────────────────────────────
// services/emailService.ts — TravelFlow AI 2.0
// Les emails sont envoyés via l'Edge Function 'send-email'
// pour que la clé Resend ne soit jamais exposée côté client.
// ─────────────────────────────────────────────────────────────

import { supabase } from './supabase';

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}

class EmailService {
  async sendEmail(options: EmailOptions): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          to:      options.to,
          subject: options.subject,
          html:    options.html,
          from:    options.from,
        },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async sendWelcomeEmail(email: string, firstName: string) {
    return this.sendEmail({
      to:      email,
      subject: `Bienvenue sur Vendrio, ${firstName} !`,
      html: `
        <div style="font-family: sans-serif; color: #374151; line-height: 1.6;">
          <h1 style="color: #FF6B35;">Le vent du voyage commence ici.</h1>
          <p>Bonjour ${firstName},</p>
          <p>Merci d'avoir rejoint <strong>Vendrio</strong>. Votre compte est maintenant actif.</p>
          <ul>
            <li><strong>Créer un voyage</strong> : Laissez notre IA planifier votre itinéraire sur mesure.</li>
            <li><strong>Activer KIKO</strong> : Votre compagnon de voyage est prêt à vous aider.</li>
            <li><strong>Scanner vos documents</strong> : Gardez vos billets et passeports en sécurité.</li>
          </ul>
          <p style="margin-top: 30px;">Bon voyage,<br>L'équipe Vendrio</p>
        </div>
      `,
    });
  }

  async sendVoyageSummaryEmail(email: string, voyageTitle: string, destination: string) {
    return this.sendEmail({
      to:      email,
      subject: `Votre programme pour ${destination} est prêt !`,
      html: `
        <div style="font-family: sans-serif; color: #374151; line-height: 1.6;">
          <h2 style="color: #FF6B35;">Votre itinéraire : ${voyageTitle}</h2>
          <p>Votre conseiller IA a fini de préparer votre voyage pour <strong>${destination}</strong>.</p>
          <p>Consultez votre programme complet dans l'application.</p>
          <div style="margin: 20px 0;">
            <a href="vendrio://voyage" style="background-color: #FF6B35; color: white; padding: 12px 24px; text-decoration: none; border-radius: 50px; font-weight: bold;">Voir mon voyage</a>
          </div>
          <p>À très vite sur Vendrio !</p>
        </div>
      `,
    });
  }
}

export const emailService = new EmailService();
