// Cache global des générations IA (table generation_cache, service_role uniquement).
// Les paramètres normalisés sont hachés ; deux utilisateurs avec les mêmes paramètres partagent
// UN seul appel LLM. N'y mettre que des sorties qui ne dépendent d'aucune donnée personnelle.

import { serviceClient } from "./auth.ts";

const encoder = new TextEncoder();

/** Clé stable : kind + paramètres normalisés (minuscules, espaces compactés, tableaux triés). */
export async function cacheKey(kind: string, params: Record<string, unknown>): Promise<string> {
  const norm = (v: unknown): unknown => {
    if (typeof v === 'string') return v.trim().toLowerCase().replace(/\s+/g, ' ');
    if (Array.isArray(v)) return v.map(norm).sort();
    return v;
  };
  const sorted = Object.keys(params).sort().map((k) => [k, norm(params[k])]);
  const data = encoder.encode(JSON.stringify([kind, sorted]));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Renvoie la sortie en cache (et compte un hit) ou null. Une erreur de cache n'est jamais bloquante. */
export async function getCached<T = unknown>(key: string, ttlDays = 30): Promise<T | null> {
  try {
    const { data, error } = await serviceClient().rpc('get_generation_cache', { p_key: key, p_ttl_days: ttlDays });
    if (error) {
      console.error('[cache] lecture:', error.message);
      return null;
    }
    return (data as T) ?? null;
  } catch (e) {
    console.error('[cache] lecture:', (e as Error).message);
    return null;
  }
}

/** Enregistre (ou remplace) une sortie. Meilleur effort : une erreur est journalisée, jamais levée. */
export async function putCached(key: string, kind: string, payload: unknown): Promise<void> {
  try {
    const { error } = await serviceClient().from('generation_cache').upsert(
      { key, kind, payload, hits: 0, created_at: new Date().toISOString(), last_hit_at: new Date().toISOString() },
      { onConflict: 'key' },
    );
    if (error) console.error('[cache] écriture:', error.message);
  } catch (e) {
    console.error('[cache] écriture:', (e as Error).message);
  }
}
