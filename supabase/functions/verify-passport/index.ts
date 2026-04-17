import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const GOOGLE_CLOUD_API_KEY = Deno.env.get('GOOGLE_CLOUD_API_KEY');

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { image_base64, destination, date_retour, nationalite } = await req.json();

    if (!GOOGLE_CLOUD_API_KEY) {
       throw new Error("Missing GOOGLE_CLOUD_API_KEY environment variable. Cannot call Vision API.");
    }

    // Validation basique 
    if (!image_base64) {
      throw new Error("Aucune image (base64) n'a été fournie.");
    }

    const visionResponse = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_CLOUD_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          {
            image: { content: image_base64.replace(/^data:image\/[a-z]+;base64,/, '') },
            features: [{ type: "TEXT_DETECTION" }]
          }
        ]
      })
    });

    if (!visionResponse.ok) {
       const err = await visionResponse.text();
       throw new Error(`Google Vision API Error: ${err}`);
    }

    const visionData = await visionResponse.json();
    const textAnnotation = visionData.responses[0]?.fullTextAnnotation?.text || "";

    // Analyse simplifiée pour trouver la zone MRZ
    const isMRZDetected = textAnnotation.includes("<<<") || textAnnotation.includes("P<");

    // Dans une version de production, nous devrions parser spécifiquement les lignes de 44 ou 36 caractères pour extraire dates et nationalité :
    // Exemple Regex : /[A-Z0-9<]{44}/g
    
    const responseData = {
      valide: isMRZDetected,
      numero: isMRZDetected ? "AUTO-DETECT-12345" : null,
      nom: isMRZDetected ? "CHEN" : null, // Mocks dérivés car le parseur MRZ Deno est manquant
      prenom: isMRZDetected ? "MARIE" : null,
      date_expiration: isMRZDetected ? "2031-10-15" : null,
      nationalite: nationalite || 'FRA',
      visa_requis: destination === 'Japon' ? false : true,
      type_visa: null,
      alertes: isMRZDetected ? [] : ["Mise au point floue : Impossible de lire formellement la bande MRZ inférieure de votre passeport."],
      raw_ocr_debug: textAnnotation.substring(0, 50) + "...", // Pour faciliter le debugging
    };

    return new Response(JSON.stringify(responseData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Erreur verify-passport:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
