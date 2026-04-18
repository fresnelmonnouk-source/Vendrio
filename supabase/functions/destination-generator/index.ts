import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY')!;
const SUPABASE_URL       = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE   = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE);

const UNSPLASH_BASE = 'https://images.unsplash.com/';

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { name, country } = await req.json();
    if (!name) throw new Error('name requis');

    // 1. Déjà en base ?
    const { data: existing } = await supabase
      .from('explorer_destinations')
      .select('*')
      .ilike('name', name.trim())
      .maybeSingle();

    if (existing) {
      return new Response(JSON.stringify(existing), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Générer avec Claude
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

    const aiRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const aiData = await aiRes.json();
    const raw = aiData.content[0].text.trim();
    const destData = JSON.parse(raw);

    // 3. Sauvegarder en base
    const { data: saved, error: saveErr } = await supabase
      .from('explorer_destinations')
      .insert({
        name:          destData.name,
        country:       destData.country || country || null,
        continent:     destData.continent,
        category:      destData.category,
        description:   destData.description,
        budgetLevel:   destData.budgetLevel,
        bestTime:      destData.bestTime,
        duration:      destData.duration,
        experiences:   destData.experiences,
        imageUrl:      destData.imageUrl,
      })
      .select()
      .single();

    if (saveErr) throw saveErr;

    return new Response(JSON.stringify(saved), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error('[destination-generator]', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
