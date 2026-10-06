import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";
import {
  requireUser, isInternalCall, serviceClient, jsonResponse, errorResponse, readJsonBody, bodyErrorResponse,
  str, rateLimit,
} from "../_shared/auth.ts";

// SÉCURITÉ (audit E-6) : plus d'envoi vers un token fourni par le client.
//  Deux modes d'appel :
//   1. UTILISATEUR (JWT) : notification vers SES PROPRES appareils uniquement. Les tokens sont
//      lus côté serveur dans `push_tokens` pour user.id ; `expo_push_token` / `user_id` du corps ignorés.
//   2. SERVICE INTERNE (cron/n8n/autre fonction) : en-tête `x-internal-secret` = secret
//      d'environnement INTERNAL_PUSH_SECRET (à créer ; si absent, ce mode est désactivé).
//      Autorise `user_id` cible (UUID) ; les tokens sont quand même lus dans `push_tokens`.
//  Aucun des deux ne permet de viser un token arbitraire.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/** Liste blanche de liens profonds : uniquement le schéma de l'app. */
function safeDeepLink(v: unknown): string | undefined {
  const s = str(v, 200);
  return /^vendrio:\/\/[A-Za-z0-9_\-/?=&.%]*$/.test(s) ? s : undefined;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse(405, 'Méthode non autorisée.');

  const internal = isInternalCall(req, 'INTERNAL_PUSH_SECRET');
  let callerId: string | null = null;
  if (!internal) {
    const auth = await requireUser(req);
    if (auth instanceof Response) return auth;
    callerId = auth.user.id;
    if (!rateLimit(`push:${callerId}`, 10, 3_600_000)) {
      return errorResponse(429, 'Trop de notifications envoyées.', 'RATE_LIMIT');
    }
  }

  try {
    const body = await readJsonBody(req, 8 * 1024);

    let targetUserId: string;
    if (internal) {
      targetUserId = str(body.user_id, 40);
      if (!UUID_RE.test(targetUserId)) return errorResponse(400, 'Requête invalide.', 'BAD_REQUEST');
    } else {
      targetUserId = callerId!; // l'utilisateur ne peut cibler que lui-même
    }

    const titre = str(body.titre, 80) || 'Nouveau message de KIKO';
    const corps = str(body.corps, 240);
    if (!corps) return errorResponse(400, 'Requête invalide.', 'BAD_REQUEST');
    const type = str(body.data?.type, 40) || 'push';
    const url = safeDeepLink(body.deep_link);

    const admin = serviceClient();
    const { data: tokens, error: tokErr } = await admin
      .from('push_tokens').select('token').eq('userId', targetUserId).limit(10);
    if (tokErr) {
      console.error('[send-push] lecture push_tokens:', tokErr.message);
      return errorResponse(500, 'Une erreur est survenue.', 'INTERNAL');
    }
    if (!tokens || tokens.length === 0) {
      return jsonResponse({ success: true, sent: 0 });
    }

    const messages = tokens.map((t: { token: string }) => ({
      to: t.token, sound: 'default', title: titre, body: corps, data: { type, ...(url ? { url } : {}) },
    }));

    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Accept-encoding': 'gzip, deflate', 'Content-Type': 'application/json' },
      body: JSON.stringify(messages),
    });
    if (!response.ok) {
      console.error(`[send-push] Expo Push ${response.status}`);
      return errorResponse(502, "La notification n'a pas pu être envoyée.", 'UPSTREAM_ERROR');
    }
    const tickets = (await response.json()).data ?? [];

    // Journal d'audit : la table `notifications_log` n'existe PAS dans les migrations -> l'insert échoue
    // aujourd'hui (non bloquant). À créer par migration ou à retirer (décision fondateur).
    const { error: logErr } = await admin.from('notifications_log').insert({
      user_id: targetUserId, type, titre, corps, expo_ticket: tickets,
      statut: tickets?.[0]?.status ?? 'unknown', envoye_le: new Date().toISOString(),
    });
    if (logErr) console.warn('[send-push] notifications_log indisponible:', logErr.message);

    return jsonResponse({ success: true, sent: tokens.length });
  } catch (error: any) {
    const bodyErr = bodyErrorResponse(error);
    if (bodyErr) return bodyErr;
    console.error('[send-push]', error?.message ?? error);
    return errorResponse(500, 'Une erreur est survenue.', 'INTERNAL');
  }
});
