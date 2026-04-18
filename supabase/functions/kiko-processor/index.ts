import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const GOOGLE_CLOUD_API_KEY = Deno.env.get('GOOGLE_CLOUD_API_KEY');

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  /* 
  // Authentification pour protéger vos quotas Google/Claude
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized: Missing or invalid token' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 401,
    });
  }
  */

  let action: string | undefined;
  try {
    const body = await req.json();
    action = body.action;
    const { text, targetLanguage, audio_base64 } = body;

    if (!GOOGLE_CLOUD_API_KEY) {
      throw new Error("Missing GOOGLE_CLOUD_API_KEY environment variable.");
    }

    if (action === 'translate') {
      const response = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${GOOGLE_CLOUD_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: text,
          target: targetLanguage || 'en',
          format: 'text'
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(`Translation API error: ${JSON.stringify(data)}`);

      return new Response(JSON.stringify({ 
        translatedText: data.data.translations[0].translatedText 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'transcribe') {
      // Pour une V1 simple, on utilise l'API Speech direct
      const response = await fetch(`https://speech.googleapis.com/v1/speech:recognize?key=${GOOGLE_CLOUD_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          config: {
            encoding: 'LINEAR16',
            sampleRateHertz: 16000,
            languageCode: 'fr-FR',
          },
          audio: {
            content: audio_base64
          }
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(`Speech API error: ${JSON.stringify(data)}`);

      const transcription = data.results?.[0]?.alternatives?.[0]?.transcript || "";

      return new Response(JSON.stringify({ transcription }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'ocr') {
      const response = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_CLOUD_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [
            {
              image: { content: audio_base64.replace(/^data:image\/[a-z]+;base64,/, '') },
              features: [{ type: "TEXT_DETECTION" }]
            }
          ]
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(`Vision API error: ${JSON.stringify(data)}`);

      const textAnnotation = data.responses[0]?.fullTextAnnotation?.text || "";

      return new Response(JSON.stringify({ text: textAnnotation }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'reformulate') {
      const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');
      if (!ANTHROPIC_API_KEY) throw new Error("Missing ANTHROPIC_API_KEY");

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1024,
          messages: [{
            role: 'user',
            content: `Reformule ce témoignage de voyage pour le rendre plus inspirant, fluide et "premium", tout en restant naturel. Garde la même langue. Texte : "${text}"`
          }]
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(`Claude API error: ${JSON.stringify(data)}`);

      return new Response(JSON.stringify({ 
        rephrasedText: data.content[0].text 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    throw new Error("Action non supportée");

  } catch (error: any) {
    console.error(`[Kiko-Processor Error] Action: ${action || 'unknown'} - Message:`, error.message);
    
    // Si l'erreur vient d'une réponse API non-ok, on essaie de logger le détail technique
    if (error.cause) {
      console.error('[Kiko-Processor Debug Details]:', error.cause);
    }

    return new Response(JSON.stringify({ 
      error: error.message,
      hint: "Vérifiez vos clés API Google Cloud et Claude dans Supabase Secrets, ainsi que l'activation des services dans Google Console."
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
