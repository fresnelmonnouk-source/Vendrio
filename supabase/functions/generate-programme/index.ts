import { corsHeaders } from "../_shared/cors.ts";
import { callLLM } from "../_shared/llm.ts";

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const body = await req.json();
    const { destination, nb_jours, nb_voyageurs, budget, type_voyage, contraintes } = body;

    if (!destination) throw new Error('destination requise');

    const prompt = `Tu es KIKO, expert voyage. Génère un programme JSON compact pour :
- Destination : ${destination}
- Durée : ${nb_jours} jours
- Voyageurs : ${nb_voyageurs}
- Budget : ${budget}
- Type : ${type_voyage}
- Besoins : ${Array.isArray(contraintes) ? contraintes.join(', ') : contraintes || 'Aucun'}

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

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'X-LLM-Provider': provider },
    });

  } catch (error: any) {
    console.error('[generate-programme]', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
