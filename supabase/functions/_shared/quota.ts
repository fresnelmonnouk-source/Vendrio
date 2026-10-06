// Quota quotidien PERSISTANT par utilisateur (table ai_usage, RPC atomique consume_ai_quota).
// Complète rateLimit (rafales, par isolate) : celui-ci plafonne le coût réel, quel que soit
// le nombre d'instances. À appeler APRÈS requireUser, AVANT l'appel payant (LLM, Google…).

import { errorResponse, serviceClient } from "./auth.ts";

/** Plafonds par jour (UTC) et par utilisateur. Ajustables ici, sans toucher aux fonctions. */
export const DAILY_LIMITS = {
  programme: 10,
  destination: 20,
  kiko_translate: 200,
  kiko_transcribe: 100,
  kiko_ocr: 50,
  kiko_reformulate: 20,
} as const;

export type QuotaFeature = keyof typeof DAILY_LIMITS;

/**
 * Consomme 1 unité du quota du jour. Renvoie null si OK, sinon la Response à renvoyer (429/503).
 * Fail-closed : si la base ne répond pas, on refuse (le plafond de coût prime sur la disponibilité).
 */
export async function enforceQuota(userId: string, feature: QuotaFeature): Promise<Response | null> {
  try {
    const { data, error } = await serviceClient().rpc('consume_ai_quota', {
      p_user: userId,
      p_feature: feature,
      p_limit: DAILY_LIMITS[feature],
    });
    if (error) {
      console.error(`[quota] ${feature} user=${userId}:`, error.message);
      return errorResponse(503, 'Service momentanément indisponible. Réessayez dans un instant.', 'QUOTA_UNAVAILABLE');
    }
    if (data !== true) {
      return errorResponse(429, 'Limite quotidienne atteinte. Réessayez demain.', 'QUOTA_EXCEEDED');
    }
    return null;
  } catch (e) {
    console.error(`[quota] ${feature} user=${userId}:`, (e as Error).message);
    return errorResponse(503, 'Service momentanément indisponible. Réessayez dans un instant.', 'QUOTA_UNAVAILABLE');
  }
}
