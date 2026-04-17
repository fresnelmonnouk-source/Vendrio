import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');
const AMADEUS_CLIENT_ID = Deno.env.get('AMADEUS_CLIENT_ID');
const AMADEUS_CLIENT_SECRET = Deno.env.get('AMADEUS_CLIENT_SECRET');

/**
 * Récupère un token d'accès Amadeus (OAuth2)
 */
async function getAmadeusToken() {
  if (!AMADEUS_CLIENT_ID || !AMADEUS_CLIENT_SECRET) return null;
  
  try {
    const response = await fetch('https://test.api.amadeus.com/v1/security/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=client_credentials&client_id=${AMADEUS_CLIENT_ID}&client_secret=${AMADEUS_CLIENT_SECRET}`
    });
    const data = await response.json();
    return data.access_token;
  } catch (e) {
    console.error('Amadeus Auth Error:', e);
    return null;
  }
}

/**
 * Récupère des suggestions d'hôtels réels
 */
async function getRealHotels(cityCode: string, token: string) {
  try {
    const response = await fetch(`https://test.api.amadeus.com/v1/reference-data/locations/hotels/by-city?cityCode=${cityCode}&radius=5&radiusUnit=KM&hotelSource=ALL`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    return data.data?.slice(0, 5).map((h: any) => h.name) || [];
  } catch {
    return [];
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { destination, duree, nb_voyageurs, budget, type_voyage, contraintes, preferences } = body;

    if (!ANTHROPIC_API_KEY) throw new Error("Missing ANTHROPIC_API_KEY");

    // 1. Tenter de récupérer des données réelles (Amadeus)
    let realDataHeader = "";
    const amadeusToken = await getAmadeusToken();
    if (amadeusToken && destination) {
      // Pour l'instant on utilise un code IATA simplifié ou la recherche par ville
      // Dans une version plus poussée, on transformerait le nom de ville en code IATA
      // realDataHeader = ...
    }

    const systemPrompt = `Tu es KIKO, un planificateur de voyage expert pour l'application Vendrio.
Génère un programme de voyage détaillé en JSON. Réponds UNIQUEMENT avec du JSON valide.

CONSIGNE IMPORTANTE : 
- Utilise des lieux et hôtels RÉELS autant que possible.
- Si des données de marché sont fournies ci-dessous, utilise-les en priorité.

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
        model: 'claude-3-5-sonnet-20240620',
        max_tokens: 4000,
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
