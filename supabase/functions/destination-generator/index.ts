import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { callLLM } from "../_shared/llm.ts";
import {
  requireUser, jsonResponse, errorResponse, readJsonBody, bodyErrorResponse, str, escapeLike, rateLimit,
} from "../_shared/auth.ts";
import { enforceQuota } from "../_shared/quota.ts";

const SUPABASE_URL       = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE   = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE);

const UNSPLASH_BASE = 'https://images.unsplash.com/';

// SÉCURITÉ (audit E-3) : JWT obligatoire (getUser) ; entrées plafonnées ; jokers ilike échappés ;
// sortie du LLM VALIDÉE (listes autorisées, imageUrl limitée à Unsplash) avant l'écriture service_role
// dans le catalogue public ; erreurs génériques côté client.
const CONTINENTS = ['Europe', 'Asie', 'Amériques', 'Afrique', 'Océanie', 'Moyen-Orient'];
const CATEGORIES = ['Nature', 'Culture', 'Plage', 'Aventure', 'Gastronomie'];
const BUDGETS    = ['$', '$$', '$$$'];
const IMAGE_RE   = /^https:\/\/images\.unsplash\.com\/photo-[A-Za-z0-9_-]+(\?[A-Za-z0-9=&%._-]*)?$/;

/** Valeur de prompt/recherche : tronquée, sans guillemets ni retours à la ligne. */
const field = (v: unknown, max: number) => str(v, max).replace(/["\r\n\\]+/g, ' ').trim();

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse(405, 'Méthode non autorisée.');

  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const userId = auth.user.id;

  try {
    if (!rateLimit(`destgen:${userId}`, 10, 3_600_000)) {
      return errorResponse(429, 'Trop de recherches, réessayez plus tard.', 'RATE_LIMIT');
    }

    const body = await readJsonBody(req, 4 * 1024);
    const name = field(body.name, 80);
    const country = field(body.country, 60);
    if (!name) return errorResponse(400, 'Nom requis.', 'BAD_REQUEST');

    // 1. Déjà en base ? (jokers % _ échappés : comparaison littérale insensible à la casse)
    const { data: existing } = await supabase
      .from('explorer_destinations')
      .select('*')
      .ilike('name', escapeLike(name))
      .maybeSingle();

    if (existing) {
      return new Response(JSON.stringify(existing), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Générer (la table explorer_destinations fait office de cache : le quota ne compte que les vrais appels LLM)
    const denied = await enforceQuota(userId, 'destination');
    if (denied) return denied;
    const prompt = `Tu es un expert en voyage. Génère une fiche destination complète pour "${name}"${country ? ` (${country})` : ''}.
Réponds UNIQUEMENT avec un JSON valide, sans markdown, avec exactement cette structure :
{
  "name": "Nom exact de la destination",
  "country": "Pays",
  "continent": "Europe|Asie|Amériques|Afrique|Océanie|Moyen-Orient",
  "category": "Nature|Culture|Plage|Aventure|Gastronomie",
  "description": "Description immersive de 2-3 phrases qui donne envie.",
  "budgetLevel": "$|$$|$$$",
  "bestTime": "Mois idéaux (ex: Avr–Juin · Sept–Oct)",
  "duration": "Durée recommandée (ex: 7–10 jours)",
  "experiences": ["expérience 1", "expérience 2", "expérience 3", "expérience 4", "expérience 5"],
  "imageUrl": "https://images.unsplash.com/photo-IDENTIFIANT?q=80&w=400&auto=format&fit=crop"
}
Pour imageUrl, utilise un identifiant Unsplash réel et connu pour cette destination.`;

    const { text: raw } = await callLLM({
      prompt,
      json: true,
      maxTokens: 1024,
      claudeModel: 'claude-sonnet-4-6', // fallback uniquement
      tag: 'destination-generator',
    });
    const destData = JSON.parse(raw);

    // 2b. Validation stricte de la sortie du LLM avant écriture dans le catalogue public.
    const clean = {
      name:        str(destData?.name, 80),
      country:     str(destData?.country, 60) || country || null,
      continent:   str(destData?.continent, 30),
      category:    str(destData?.category, 30),
      description: str(destData?.description, 600),
      budgetLevel: str(destData?.budgetLevel, 5),
      bestTime:    str(destData?.bestTime, 80),
      duration:    str(destData?.duration, 60),
      experiences: Array.isArray(destData?.experiences)
        ? destData.experiences.slice(0, 8).map((e: unknown) => str(e, 120)).filter(Boolean)
        : [],
      imageUrl:    str(destData?.imageUrl, 300),
    };
    if (!clean.name || !clean.description
      || !CONTINENTS.includes(clean.continent) || !CATEGORIES.includes(clean.category) || !BUDGETS.includes(clean.budgetLevel)
      || !clean.imageUrl.startsWith(UNSPLASH_BASE) || !IMAGE_RE.test(clean.imageUrl)) {
      console.error('[destination-generator] sortie LLM invalide, rejetée:', JSON.stringify(clean).slice(0, 300));
      return errorResponse(502, 'Impossible de générer cette destination pour le moment.', 'UPSTREAM_ERROR');
    }

    // 3. Sauvegarder en base
    const { data: saved, error: saveErr } = await supabase
      .from('explorer_destinations')
      .insert(clean)
      .select()
      .single();

    if (saveErr) throw saveErr;

    return jsonResponse(saved);

  } catch (err: any) {
    const bodyErr = bodyErrorResponse(err);
    if (bodyErr) return bodyErr;
    console.error('[destination-generator]', `user=${userId}`, err?.message ?? err);
    return errorResponse(500, 'Une erreur est survenue. Réessayez plus tard.', 'INTERNAL');
  }
});
