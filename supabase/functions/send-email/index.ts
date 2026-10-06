import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";
import {
  requireUser, jsonResponse, errorResponse, readJsonBody, bodyErrorResponse, str, escapeHtml, rateLimit,
} from "../_shared/auth.ts";

// SÉCURITÉ (audit E-2) : plus de relais ouvert.
//  - JWT vérifié (getUser) ; le destinataire est TOUJOURS l'e-mail du compte authentifié.
//  - `from`, `to`, `subject` et `html` du client sont IGNORÉS : l'appelant choisit un
//    `template` parmi une liste blanche + de courtes variables, échappées côté serveur.

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const RESEND_API_URL = 'https://api.resend.com/emails';
const FROM           = 'Vendrio <hello@vendrio.com>';

type Vars = Record<string, string>;
interface Template { subject: (v: Vars) => string; html: (v: Vars) => string; }

const wrap = (inner: string) =>
  `<div style="font-family: sans-serif; color: #374151; line-height: 1.6;">${inner}</div>`;

const TEMPLATES: Record<string, Template> = {
  welcome: {
    subject: (v) => `Bienvenue sur Vendrio, ${v.firstName} !`,
    html: (v) => wrap(`
      <h1 style="color: #FF6B35;">Le vent du voyage commence ici.</h1>
      <p>Bonjour ${escapeHtml(v.firstName)},</p>
      <p>Merci d'avoir rejoint <strong>Vendrio</strong>. Votre compte est maintenant actif.</p>
      <ul>
        <li><strong>Créer un voyage</strong> : Laissez notre IA planifier votre itinéraire sur mesure.</li>
        <li><strong>Activer KIKO</strong> : Votre compagnon de voyage est prêt à vous aider.</li>
        <li><strong>Scanner vos documents</strong> : Gardez vos billets et passeports en sécurité.</li>
      </ul>
      <p style="margin-top: 30px;">Bon voyage,<br>L'équipe Vendrio</p>`),
  },
  voyage_summary: {
    subject: (v) => `Votre programme pour ${v.destination} est prêt !`,
    html: (v) => wrap(`
      <h2 style="color: #FF6B35;">Votre itinéraire : ${escapeHtml(v.voyageTitle)}</h2>
      <p>Votre conseiller IA a fini de préparer votre voyage pour <strong>${escapeHtml(v.destination)}</strong>.</p>
      <p>Consultez votre programme complet dans l'application.</p>
      <div style="margin: 20px 0;">
        <a href="vendrio://voyage" style="background-color: #FF6B35; color: white; padding: 12px 24px; text-decoration: none; border-radius: 50px; font-weight: bold;">Voir mon voyage</a>
      </div>
      <p>À très vite sur Vendrio !</p>`),
  },
};

// Variables acceptées par gabarit + longueur max (tout le reste est ignoré).
const ALLOWED_VARS: Record<string, Record<string, number>> = {
  welcome:        { firstName: 60 },
  voyage_summary: { voyageTitle: 120, destination: 80 },
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse(405, 'Méthode non autorisée.');

  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const userEmail = auth.user.email;
  if (!userEmail) return errorResponse(400, 'Aucune adresse e-mail sur ce compte.', 'NO_EMAIL');

  try {
    if (!RESEND_API_KEY) {
      console.error('[send-email] RESEND_API_KEY manquante dans les secrets de la fonction.');
      return errorResponse(500, 'Service indisponible.', 'SERVER_MISCONFIGURED');
    }

    // Anti-rafale : 5 e-mails / heure / utilisateur (best effort, par isolate).
    if (!rateLimit(`email:${auth.user.id}`, 5, 3_600_000)) {
      return errorResponse(429, "Trop d'e-mails envoyés. Réessayez plus tard.", 'RATE_LIMIT');
    }

    const body = await readJsonBody(req, 8 * 1024);
    const name = str(body.template, 40);
    const tpl = TEMPLATES[name];
    if (!tpl) return errorResponse(400, 'Modèle inconnu.', 'BAD_REQUEST');

    const vars: Vars = {};
    for (const [key, max] of Object.entries(ALLOWED_VARS[name])) {
      vars[key] = str(body.variables?.[key], max) || (key === 'firstName' ? 'Voyageur' : '');
    }
    // Le sujet est du texte brut (pas du HTML) : on neutralise tout saut de ligne (injection d'en-tête).
    const subject = tpl.subject(vars).replace(/[\r\n]+/g, ' ').slice(0, 200);

    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${RESEND_API_KEY}` },
      body: JSON.stringify({ from: FROM, to: [userEmail], subject, html: tpl.html(vars) }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error(`[send-email] Resend ${response.status}:`, detail.slice(0, 200));
      return errorResponse(502, "L'e-mail n'a pas pu être envoyé.", 'UPSTREAM_ERROR');
    }

    return jsonResponse({ success: true });
  } catch (error: any) {
    const bodyErr = bodyErrorResponse(error);
    if (bodyErr) return bodyErr;
    console.error('[send-email]', error?.message ?? error);
    return errorResponse(500, 'Une erreur est survenue.', 'INTERNAL');
  }
});
