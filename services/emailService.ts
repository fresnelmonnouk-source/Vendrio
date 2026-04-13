// ─────────────────────────────────────────────────────────────
// services/emailService.ts — TravelFlow AI V1.0
// Gestion des emails transactionnels via Resend (REST API)
// ─────────────────────────────────────────────────────────────

import Constants from 'expo-constants';

const RESEND_API_URL = 'https://api.resend.com/emails';

// Note: En production Expo, la clé devrait être gérée via une Edge Function Supabase
// pour ne pas être exposée dans le bundle client.
const RESEND_API_KEY = process.env.EXPO_PUBLIC_RESEND_API_KEY || '';

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}

class EmailService {
  private fromDefault = 'TravelFlow AI <hello@travelflow.ai>';

  /**
   * Envoi d'un email via l'API REST de Resend
   */
  async sendEmail(options: EmailOptions): Promise<{ success: boolean; data?: any; error?: string }> {
    if (!RESEND_API_KEY) {
      console.warn('[EmailService] RESEND_API_KEY manquante. Simulation de l\'envoi.');
      return { success: true, data: { id: 'mock-id-' + Date.now() } };
    }

    try {
      const response = await fetch(RESEND_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: options.from || this.fromDefault,
          to: options.to,
          subject: options.subject,
          html: options.html,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Erreur lors de l\'envoi de l\'email');
      }

      return { success: true, data };
    } catch (error: any) {
      console.error('[EmailService] Erreur:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Email de bienvenue après inscription
   */
  async sendWelcomeEmail(email: string, firstName: string) {
    return this.sendEmail({
      to: email,
      subject: `Bienvenue chez TravelFlow, ${firstName} ! 🌍`,
      html: `
        <div style="font-family: sans-serif; color: #374151; line-height: 1.6;">
          <h1 style="color: #FF6B35;">Prêt pour l'aventure ?</h1>
          <p>Bonjour ${firstName},</p>
          <p>Merci d'avoir rejoint <strong>TravelFlow AI</strong>. Votre compte est maintenant actif.</p>
          <p>Voici ce que vous pouvez faire dès maintenant :</p>
          <ul>
            <li><strong>Créer un voyage</strong> : Laissez notre IA planifier votre itinéraire sur mesure.</li>
            <li><strong>Activer KIKO</strong> : Votre traducteur personnel est prêt à vous aider.</li>
            <li><strong>Scanner vos documents</strong> : Gardez vos billets et passeports en sécurité et hors-ligne.</li>
          </ul>
          <p style="margin-top: 30px;">Bon voyage,<br>L'équipe TravelFlow</p>
        </div>
      `,
    });
  }

  /**
   * Rapport de programme généré
   */
  async sendVoyageSummaryEmail(email: string, voyageTitle: string, destination: string) {
    return this.sendEmail({
      to: email,
      subject: `Votre programme pour ${destination} est prêt ! ✈️`,
      html: `
        <div style="font-family: sans-serif; color: #374151; line-height: 1.6;">
          <h2 style="color: #FF6B35;">Votre itinéraire : ${voyageTitle}</h2>
          <p>Votre conseiller IA a fini de préparer votre voyage sur mesure pour <strong>${destination}</strong>.</p>
          <p>Vous pouvez consulter votre programme complet jour par jour directement dans l'application.</p>
          <div style="margin: 20px 0;">
            <a href="travelflow://voyage" style="background-color: #FF6B35; color: white; padding: 12px 24px; text-decoration: none; border-radius: 50px; font-weight: bold;">Voir mon voyage</a>
          </div>
          <p>À très vite sur TravelFlow AI !</p>
        </div>
      `,
    });
  }
}

export const emailService = new EmailService();
