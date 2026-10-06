// Helpers d'authentification et de validation partagés par les Edge Functions.
// Fondé sur le gabarit de l'audit sécurité (security-roles-audit.md).
//
// RÈGLE : l'identité vient TOUJOURS du JWT (auth.getUser), jamais du corps de la requête.
// Un JWT « anon » est valide pour verify_jwt = true : seule getUser() prouve qu'il s'agit
// d'un utilisateur connecté (la clé anon n'a pas de `sub` -> getUser échoue -> 401).

import { createClient, type SupabaseClient, type User } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "./cors.ts";

export interface AuthedUser {
  user: User;
  /** Client lié au JWT de l'appelant : soumis à la RLS (à préférer pour lire ses propres données). */
  client: SupabaseClient;
}

/** Réponse JSON standard (CORS inclus). */
export function jsonResponse(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', ...extraHeaders },
  });
}

/** Erreur générique côté client : jamais de détail interne (le détail va dans console.error). */
export function errorResponse(status: number, message: string, errorCode?: string): Response {
  return jsonResponse({ error: message, ...(errorCode ? { error_code: errorCode } : {}) }, status);
}

/**
 * Vérifie le JWT de l'appelant via auth.getUser().
 * Renvoie { user, client } ou une Response 401 (JSON, sans détail interne).
 *
 * Usage :
 *   const auth = await requireUser(req);
 *   if (auth instanceof Response) return auth;
 *   const userId = auth.user.id; // jamais lu dans le corps
 */
export async function requireUser(req: Request): Promise<AuthedUser | Response> {
  const unauthorized = () => errorResponse(401, 'Non authentifié.', 'UNAUTHORIZED');

  const header = req.headers.get('Authorization') ?? '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return unauthorized();
  const token = match[1].trim();

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !anonKey) {
    console.error('[auth] SUPABASE_URL / SUPABASE_ANON_KEY manquants dans l\'environnement de la fonction.');
    return errorResponse(500, 'Service indisponible.', 'SERVER_MISCONFIGURED');
  }

  try {
    const client = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser(token);
    if (error || !data?.user) return unauthorized();
    return { user: data.user, client };
  } catch (e) {
    console.error('[auth] getUser a échoué:', (e as Error).message);
    return unauthorized();
  }
}

/** Client service_role (contourne la RLS) : à n'utiliser qu'APRÈS requireUser et avec user.id. */
export function serviceClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Comparaison à temps constant (secrets partagés). */
export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const len = Math.max(x.length, y.length);
  for (let i = 0; i < len; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/**
 * Appel « service interne » (cron, n8n, autre fonction) : en-tête `x-internal-secret`
 * comparé au secret d'environnement indiqué. Refuse si le secret n'est pas posé (fail-closed).
 */
export function isInternalCall(req: Request, envName: string): boolean {
  const expected = Deno.env.get(envName);
  if (!expected) return false;
  const provided = req.headers.get('x-internal-secret') ?? '';
  return timingSafeEqual(provided, expected);
}

// ── Validation / plafonds ─────────────────────────────────────

/** Lit le corps JSON en refusant les corps trop gros (octets). Lève une Error('PAYLOAD_TOO_LARGE'|'BAD_JSON'). */
export async function readJsonBody(req: Request, maxBytes: number): Promise<Record<string, any>> {
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > maxBytes) throw new Error('PAYLOAD_TOO_LARGE');
  const text = await req.text();
  if (text.length > maxBytes) throw new Error('PAYLOAD_TOO_LARGE');
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('BAD_JSON');
    return parsed;
  } catch {
    throw new Error('BAD_JSON');
  }
}

/** Chaîne bornée, tronquée à `max` ; renvoie '' si ce n'est pas une chaîne. */
export function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

/** Entier borné dans [min, max], sinon `fallback`. */
export function int(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Échappe les jokers LIKE/ILIKE (%, _, \) pour une comparaison littérale. */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// ── Limiteur de débit « best effort » (mémoire de l'isolate) ───
// Les isolates Edge sont éphémères et multiples : ce limiteur freine les rafales mais ne
// remplace PAS un quota persistant (table ai_usage / passport_scan_logs) — voir README-securite.md.
const buckets = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) { // garde-fou mémoire
    for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
  }
  return true;
}

/** Traduit les erreurs de lecture de corps en réponses génériques. */
export function bodyErrorResponse(e: unknown): Response | null {
  const m = (e as Error)?.message;
  if (m === 'PAYLOAD_TOO_LARGE') return errorResponse(413, 'Requête trop volumineuse.', 'PAYLOAD_TOO_LARGE');
  if (m === 'BAD_JSON') return errorResponse(400, 'Requête invalide.', 'BAD_REQUEST');
  return null;
}
