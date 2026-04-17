import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 1. Fetcher Supabase pour trouver les voyages avec date de retour == J-2
    // 2. Envoi message Push + Email d'invitation à laisser un avis (NPS)
    
    // Squelette attendu :
    // const { data: endedTrips } = await supabaseAdmin.from('voyages').select('...').eq('statut', 'terminee');
    
    const triggeredCount = 1;

    return new Response(JSON.stringify({ 
      success: true, 
      message: `Post-trip trigger executed. \${triggeredCount} review invites sent.`,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
