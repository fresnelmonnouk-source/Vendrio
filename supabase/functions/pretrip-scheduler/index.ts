import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const SUPABASE_URL           = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_KEY   = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CRON_SECRET            = Deno.env.get('CRON_SECRET');
const EXPO_PUSH_API          = 'https://exp.host/--/api/v2/push/send';

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // Vérification du token CRON (appelé automatiquement par le scheduler n8n / cron)
  const authHeader = req.headers.get('Authorization');
  if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 401,
    });
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    const today    = new Date();
    const dateJ1   = new Date(today); dateJ1.setDate(today.getDate() + 1);
    const dateJ14  = new Date(today); dateJ14.setDate(today.getDate() + 14);

    const fmt = (d: Date) => d.toISOString().split('T')[0];

    // Récupère les voyages dont le départ est entre J+1 et J+14
    const { data: voyages, error: fetchError } = await supabase
      .from('voyages')
      .select('id, titre, destination, date_depart, user_id, profiles(expo_push_token, prenom)')
      .gte('date_depart', fmt(dateJ1))
      .lte('date_depart', fmt(dateJ14))
      .eq('statut', 'planifie');

    if (fetchError) throw new Error(`Supabase fetch error: ${fetchError.message}`);

    if (!voyages || voyages.length === 0) {
      return new Response(JSON.stringify({ success: true, dispatched_to: 0, message: 'Aucun voyage à notifier.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let dispatched = 0;
    const errors: string[] = [];

    for (const voyage of voyages) {
      const profile      = Array.isArray(voyage.profiles) ? voyage.profiles[0] : voyage.profiles;
      const pushToken    = profile?.expo_push_token;
      const prenom       = profile?.prenom || 'Voyageur';
      const depart       = new Date(voyage.date_depart);
      const joursRestants = Math.round((depart.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      if (!pushToken) continue;

      const message = {
        to:    pushToken,
        sound: 'default',
        title: `✈️ Départ dans ${joursRestants} jour${joursRestants > 1 ? 's' : ''} !`,
        body:  `${prenom}, votre voyage pour ${voyage.destination} approche. Votre checklist pré-départ vous attend.`,
        data:  { voyage_id: voyage.id, screen: 'pretrip' },
      };

      try {
        const pushRes = await fetch(EXPO_PUSH_API, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body:    JSON.stringify(message),
        });

        if (!pushRes.ok) throw new Error(`Expo push failed: ${pushRes.status}`);

        // Log de la notification en base
        await supabase.from('notifications_log').insert({
          user_id:    voyage.user_id,
          voyage_id:  voyage.id,
          type:       'pretrip_reminder',
          titre:      message.title,
          corps:      message.body,
          envoye_le:  new Date().toISOString(),
        });

        dispatched++;
      } catch (pushError: any) {
        errors.push(`voyage ${voyage.id}: ${pushError.message}`);
      }
    }

    return new Response(JSON.stringify({
      success:      true,
      dispatched_to: dispatched,
      errors:       errors.length > 0 ? errors : undefined,
      message:      `Pre-trip scheduler exécuté. ${dispatched} voyageur(s) notifié(s).`,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
