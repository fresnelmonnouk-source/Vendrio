import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const SUPABASE_URL         = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { user_id, expo_push_token, titre, corps, data, deep_link } = await req.json();

    if (!expo_push_token) {
      throw new Error("expo_push_token est obligatoire pour envoyer une notification");
    }

    const message = {
      to:    expo_push_token,
      sound: 'default',
      title: titre || 'Nouveau message de KIKO',
      body:  corps,
      data:  { ...data, url: deep_link },
    };

    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method:  'POST',
      headers: {
        Accept:           'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type':   'application/json',
      },
      body: JSON.stringify(message),
    });

    if (!response.ok) {
      throw new Error(`Expo Push Error: ${response.status}`);
    }

    const ticketJSON = await response.json();
    const ticket     = ticketJSON.data;

    // Persistance du ticket dans la table notifications_log
    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
      await supabase.from('notifications_log').insert({
        user_id:      user_id   || null,
        type:         data?.type || 'push',
        titre:        titre      || null,
        corps:        corps      || null,
        expo_ticket:  ticket     || null,
        statut:       ticket?.status || 'unknown',
        envoye_le:    new Date().toISOString(),
      });
    }

    return new Response(JSON.stringify({ success: true, ticket }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
