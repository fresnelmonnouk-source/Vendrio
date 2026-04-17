// Origines autorisées : app Expo (scheme custom), preview web EAS, localhost dev
const ALLOWED_ORIGINS = [
  'https://glhyirjnngxlslpwfpdx.supabase.co',
  'exp://',          // Expo Go (dev)
  'vendrio://',      // Scheme de l'app en production
  'http://localhost:8081',
  'http://localhost:19006',
];

export function getCorsHeaders(requestOrigin: string | null): Record<string, string> {
  const origin = requestOrigin || '';
  const allowed = ALLOWED_ORIGINS.some((o) => origin.startsWith(o));
  return {
    'Access-Control-Allow-Origin': allowed ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

// Rétrocompatibilité pour les fonctions existantes (à migrer vers getCorsHeaders)
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
