import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');

serve(async (req) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { destination, duree, nb_voyageurs, budget, type_voyage, contraintes, preferences } = await req.json();

    if (!ANTHROPIC_API_KEY) {
      throw new Error("Missing ANTHROPIC_API_KEY environment variable");
    }

    const systemPrompt = `Tu es KIKO, un planificateur de voyage expert pour l'application Vendrio.
Génère un programme de voyage détaillé en JSON. Réponds UNIQUEMENT avec du JSON valide, sans blabla, et sans entourer le JSON libre de balises markdown (comme \`\`\`json).

Le JSON doit avoir cette structure EXACTE :
{
  "jours": [
    {
      "numero": 1,
      "ville": "Nom de ville",
      "titre": "Titre excitant de la journée",
      "activites": [
        {
          "title": "Nom de l'activité",
          "timeEstimate": "Ex: 09:00 - 12:00",
          "description": "Explication courte",
          "location": "Quartier/Adresse",
          "bookingRequired": false,
          "priceApprox": 0
        }
      ],
      "accommodation": {
        "name": "Nom d'un hôtel recommandé",
        "address": "Adresse approximative",
        "checkInTime": "14:00",
        "checkOutTime": "11:00",
        "description": "Petit texte descriptif"
      },
      "restaurants": [
        {
          "name": "Nom restaurant",
          "mealType": "dinner",
          "budgetCategory": "$$",
          "cuisineType": "Spécialité",
          "address": "Adresse",
          "mustTry": "Plat recommandé"
        }
      ],
      "dailyBudgetApprox": 150,
      "iaNotes": "Conseil spécifique pour cette journée.",
      "photoSuggestionUrl": "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=500&q=80"
    }
  ],
  "budget_total": {
    "montant": 2000,
    "devise": "EUR"
  },
  "conseils_generaux": ["Conseil 1", "Conseil 2"]
}
`;

    const userPrompt = `Crée un programme de ${duree} jours à ${destination} pour ${nb_voyageurs} personnes.
Budget : ${budget}.
Type de voyage : ${type_voyage}.
Contraintes : ${contraintes?.join(', ') || 'Aucune'}.
Préférences : ${JSON.stringify(preferences || {})}.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4000,
        temperature: 0.7,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Anthropic API Error: ${response.status} ${errorText}`);
    }

    const aiRes = await response.json();
    let jsonContent = aiRes.content[0].text;
    
    // Nettoyage Markdown de sécurité
    jsonContent = jsonContent.replace(/^```json?\\n/g, "").replace(/\\n```$/g, "").trim();

    return new Response(jsonContent, {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Erreur :', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
