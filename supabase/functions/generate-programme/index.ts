import { corsHeaders } from "../_shared/cors.ts";
import { callLLM } from "../_shared/llm.ts";
import {
  requireUser, jsonResponse, errorResponse, readJsonBody, bodyErrorResponse, str, int, rateLimit,
} from "../_shared/auth.ts";
import { enforceQuota } from "../_shared/quota.ts";
import { cacheKey, getCached, putCached } from "../_shared/cache.ts";

// SÉCURITÉ (audit E-3) : JWT obligatoire (getUser) ; champs plafonnés (le prompt est construit
// avec des valeurs bornées, sans retours à la ligne) ; erreurs génériques côté client.

/** Valeur de prompt : tronquée et aplatie (pas de saut de ligne => moins d'injection de consignes). */
const field = (v: unknown, max: number) => str(v, max).replace(/[\r\n]+/g, ' ');

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse(405, 'Méthode non autorisée.');

  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const userId = auth.user.id;

  try {
    // Génération coûteuse : 5 programmes / 10 min / utilisateur (best effort, par isolate).
    if (!rateLimit(`prog:${userId}`, 5, 600_000)) {
      return errorResponse(429, 'Trop de générations, patientez quelques minutes.', 'RATE_LIMIT');
    }

    const body = await readJsonBody(req, 16 * 1024);
    const destination = field(body.destination, 80);
    const nb_jours = int(body.nb_jours, 1, 30, 7);
    const nb_voyageurs = int(body.nb_voyageurs, 1, 20, 2);
    const budget = field(body.budget, 40) || 'Non précisé';
    const type_voyage = field(body.type_voyage, 60) || 'Tout mélanger';
    const contraintesList: unknown[] = Array.isArray(body.contraintes) ? body.contraintes.slice(0, 10) : [body.contraintes];
    const contraintes = contraintesList.map((c) => field(c, 60)).filter(Boolean).join(', ').slice(0, 500);

    if (!destination) return errorResponse(400, 'Destination requise.', 'BAD_REQUEST');

    // Cache global : mêmes paramètres = un seul appel LLM pour tous (`fresh: true` force une régénération).
    // Le prompt ne contient aucune donnée personnelle : la sortie est partageable.
    const key = await cacheKey('programme', { destination, nb_jours, nb_voyageurs, budget, type_voyage, contraintes });
    if (body.fresh !== true) {
      const hit = await getCached<{ jours?: unknown[] }>(key);
      if (hit && Array.isArray(hit.jours)) return jsonResponse(hit, 200, { 'X-Cache': 'HIT' });
    }

    // Seul un appel LLM réel consomme le quota quotidien.
    const denied = await enforceQuota(userId, 'programme');
    if (denied) return denied;

    const prompt = `Tu es KIKO, expert voyage. Génère un programme JSON compact pour :
- Destination : ${destination}
- Durée : ${nb_jours} jours
- Voyageurs : ${nb_voyageurs}
- Budget : ${budget}
- Type : ${type_voyage}
- Besoins : ${contraintes || 'Aucun'}

JSON UNIQUEMENT (sans markdown), structure exacte :
{"jours":[{"numero":1,"ville":"Ville","titre":"Titre court","iaNotes":"1 conseil bref","activites":[{"title":"Lieu","timeEstimate":"09:00","description":"5 mots max","location":"Adresse","bookingRequired":false,"priceApprox":10}],"accommodation":{"name":"Hôtel réel","address":"Adresse","checkInTime":"14:00","checkOutTime":"11:00","description":"3 mots"},"restaurants":[{"name":"Restaurant","mealType":"lunch","budgetCategory":"$$","cuisineType":"Locale","address":"Adresse","mustTry":"Plat"}],"dailyBudgetApprox":120}],"budget_total":{"montant":2000,"devise":"EUR"},"conseils_generaux":["Conseil 1","Conseil 2"]}

RÈGLES STRICTES :
- Max 2 activités/jour
- Max 1 restaurant/jour
- Descriptions : 5 mots maximum
- Lieux RÉELS uniquement
- Pas de photoSuggestionUrl (omets ce champ)`;

    const { text: raw, provider } = await callLLM({
      prompt,
      json: true,
      maxTokens: 4000,
      temperature: 0.4,
      timeoutMs: 55_000,
      claudeModel: 'claude-3-haiku-20240307', // fallback uniquement
      tag: 'generate-programme',
    });

    // Valider que c'est du JSON (le helper a déjà retiré les fences markdown)
    const parsed = JSON.parse(raw);
    if (!parsed.jours || !Array.isArray(parsed.jours)) {
      throw new Error("Structure JSON invalide : 'jours' manquant");
    }

    await putCached(key, 'programme', parsed);
    return jsonResponse(parsed, 200, { 'X-LLM-Provider': provider, 'X-Cache': 'MISS' });

  } catch (error: any) {
    const bodyErr = bodyErrorResponse(error);
    if (bodyErr) return bodyErr;
    console.error('[generate-programme]', `user=${userId}`, error?.message ?? error);
    return errorResponse(500, "La génération a échoué. Réessayez dans un instant.", 'INTERNAL');
  }
});
