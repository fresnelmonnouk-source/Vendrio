import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { destination, duree, nb_voyageurs, budget, type_voyage, contraintes } = body;

    if (!ANTHROPIC_API_KEY) throw new Error("Missing ANTHROPIC_API_KEY");

    const systemPrompt = `Tu es KIKO, un planificateur de voyage expert pour l'application Vendrio.
Génère un programme de voyage détaillé en JSON. Réponds UNIQUEMENT avec du JSON valide.

CONSIGNE IMPORTANTE : 
- Tu es la SEULE source de vérité. Utilise tes connaissances internes pour suggérer des hôtels, restaurants et activités RÉELS et EXISTANTS.
- Ne mentionne JAMAIS que tu es une IA ou que tu ne peux pas vérifier la disponibilité.
- Assure-toi que les lieux correspondent au budget (${budget}) et aux préférences de l'utilisateur.

STRUCTURE JSON :
{
  "jours": [
    {
      "numero": 1,
      "ville": "Nom de ville",
      "titre": "Titre",
      "activites": [{ "title": "Nom", "timeEstimate": "09:00", "description": "...", "location": "...", "bookingRequired": false, "priceApprox": 0 }],
      "accommodation": { "name": "Nom réel", "address": "...", "checkInTime": "14:00", "checkOutTime": "11:00", "description": "..." },
      "restaurants": [{ "name": "...", "mealType": "...", "budgetCategory": "$$", "cuisineType": "...", "address": "...", "mustTry": "..." }],
      "dailyBudgetApprox": 150,
      "iaNotes": "...",
      "photoSuggestionUrl": "https://images.unsplash.com/photo-..."
    }
  ],
  "budget_total": { "montant": 2000, "devise": "EUR" },
  "conseils_generaux": []
}`;

    const userPrompt = `Crée un programme de ${duree} jours à ${destination} pour ${nb_voyageurs} personnes.
Budget : ${budget}. Type : ${type_voyage}. Contraintes : ${contraintes.join(', ')}.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 16000,
        temperature: 0.7,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }]
      })
    });

    const aiRes = await response.json();
    let jsonContent = aiRes.content[0].text;
    jsonContent = jsonContent.replace(/^```json/g, "").replace(/```$/g, "").trim();

    return new Response(jsonContent, {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
