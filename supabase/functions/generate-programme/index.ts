import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const body = await req.json();
    const { destination, nb_jours, nb_voyageurs, budget, type_voyage, contraintes } = body;

    if (!ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY manquant');
    if (!destination) throw new Error('destination requise');

    const prompt = `Tu es KIKO, expert voyage pour l'app Vendrio. Génère un programme pour :
- Destination : ${destination}
- Durée : ${nb_jours} jours
- Voyageurs : ${nb_voyageurs}
- Budget : ${budget}
- Type : ${type_voyage}
- Besoins : ${Array.isArray(contraintes) ? contraintes.join(', ') : contraintes || 'Aucun'}

Réponds UNIQUEMENT avec du JSON valide (sans markdown) avec cette structure exacte :
{
  "jours": [
    {
      "numero": 1,
      "ville": "Ville",
      "titre": "Titre inspirant du jour",
      "iaNotes": "Conseil pratique du jour en 1-2 phrases",
      "photoSuggestionUrl": "https://images.unsplash.com/photo-XXXX?q=80&w=400&auto=format&fit=crop",
      "activites": [
        { "title": "Nom lieu", "timeEstimate": "09:00", "description": "Description courte", "location": "Adresse", "bookingRequired": false, "priceApprox": 10 }
      ],
      "accommodation": { "name": "Nom hôtel réel", "address": "Adresse", "checkInTime": "14:00", "checkOutTime": "11:00", "description": "Description courte" },
      "restaurants": [
        { "name": "Nom restaurant", "mealType": "lunch", "budgetCategory": "$$", "cuisineType": "Locale", "address": "Adresse", "mustTry": "Plat signature" }
      ],
      "dailyBudgetApprox": 120
    }
  ],
  "budget_total": { "montant": 2000, "devise": "EUR" },
  "conseils_generaux": ["Conseil 1", "Conseil 2", "Conseil 3"]
}

RÈGLES : Max 3 activités/jour, max 2 restaurants/jour. Utilise des lieux RÉELS et EXISTANTS.`;

    const claudeController = new AbortController();
    const claudeTimeout = setTimeout(() => claudeController.abort(), 45_000);

    let response: Response;
    try {
      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 3500,
          temperature: 0.4,
          messages: [{ role: 'user', content: prompt }],
        }),
        signal: claudeController.signal,
      });
    } finally {
      clearTimeout(claudeTimeout);
    }

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Claude API ${response.status}: ${errText.slice(0, 100)}`);
    }

    const aiRes = await response.json();
    let raw = aiRes.content?.[0]?.text?.trim() ?? '';

    // Nettoyer les balises markdown si présentes
    raw = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();

    // Valider que c'est du JSON
    const parsed = JSON.parse(raw);
    if (!parsed.jours || !Array.isArray(parsed.jours)) {
      throw new Error("Structure JSON invalide : 'jours' manquant");
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('[generate-programme]', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
