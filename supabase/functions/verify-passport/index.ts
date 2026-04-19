import { corsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const GOOGLE_CLOUD_API_KEY = Deno.env.get('GOOGLE_CLOUD_API_KEY');
const SUPABASE_URL         = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const MAX_SCANS_PER_DAY = 20; // Augmenté pour les phases de test (5 -> 20)

// ─────────────────────────────────────────────────────────────
// Parseur MRZ (Machine Readable Zone) — Format TD3 (passeport)
// Standard OACI — valable pour TOUS les passeports mondiaux
// Ligne 1 : 44 chars  |  Ligne 2 : 44 chars
// ─────────────────────────────────────────────────────────────

const MRZ_CHAR_VALUES: Record<string, number> = {};
'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((c, i) => { MRZ_CHAR_VALUES[c] = i + 10; });
'0123456789'.split('').forEach((c) => { MRZ_CHAR_VALUES[c] = parseInt(c); });
MRZ_CHAR_VALUES['<'] = 0;

const MRZ_WEIGHTS = [7, 3, 1];

function mrzCheckDigit(str: string): number {
  let total = 0;
  for (let i = 0; i < str.length; i++) {
    total += (MRZ_CHAR_VALUES[str[i]] ?? 0) * MRZ_WEIGHTS[i % 3];
  }
  return total % 10;
}

function mrzToDate(s: string): string | null {
  if (!s || s.length !== 6 || s.includes('<')) return null;
  const yy = parseInt(s.slice(0, 2));
  const mm  = s.slice(2, 4);
  const dd  = s.slice(4, 6);
  // Convention OACI : <= 30 = 20xx, > 30 = 19xx
  const yyyy = yy <= 30 ? 2000 + yy : 1900 + yy;
  return `${yyyy}-${mm}-${dd}`;
}

function cleanMrzName(raw: string): string {
  return raw.replace(/<+/g, ' ').trim();
}

interface MrzResult {
  valide: boolean;
  numero: string | null;
  nom: string | null;
  prenom: string | null;
  date_naissance: string | null;
  date_expiration: string | null;
  nationalite: string | null;
  sexe: string | null;
  alertes: string[];
  check_digits_ok: boolean;
}

function parseMRZ(line1: string, line2: string): MrzResult {
  const alertes: string[] = [];

  const l1 = line1.replace(/[^A-Z0-9<]/g, '').padEnd(44, '<').slice(0, 44);
  const l2 = line2.replace(/[^A-Z0-9<]/g, '').padEnd(44, '<').slice(0, 44);

  const nameField = l1.slice(5, 44);
  const nameParts = nameField.split('<<');
  const nom    = nameParts[0] ? cleanMrzName(nameParts[0]) : null;
  const prenom = nameParts[1] ? cleanMrzName(nameParts[1]) : null;

  const docNumber     = l2.slice(0, 9).replace(/<+$/, '');
  const docCheckDigit = parseInt(l2[9]);
  const nationalite   = l2.slice(10, 13).replace(/<+$/, '');
  const dobRaw        = l2.slice(13, 19);
  const dobCheck      = parseInt(l2[19]);
  const sexe          = l2[20] === 'M' ? 'M' : l2[20] === 'F' ? 'F' : null;
  const expiryRaw     = l2.slice(21, 27);
  const expiryCheck   = parseInt(l2[27]);

  const docCheckOk    = mrzCheckDigit(l2.slice(0, 9)) === docCheckDigit;
  const dobCheckOk    = mrzCheckDigit(dobRaw) === dobCheck;
  const expiryCheckOk = mrzCheckDigit(expiryRaw) === expiryCheck;
  const checkDigitsOk = docCheckOk && dobCheckOk && expiryCheckOk;

  if (!docCheckOk)    alertes.push("Chiffre de contrôle du numéro de passeport invalide.");
  if (!dobCheckOk)    alertes.push("Chiffre de contrôle de la date de naissance invalide.");
  if (!expiryCheckOk) alertes.push("Chiffre de contrôle de la date d'expiration invalide.");

  return {
    valide:          checkDigitsOk && !!docNumber,
    numero:          docNumber || null,
    nom,
    prenom,
    date_naissance:  mrzToDate(dobRaw),
    date_expiration: mrzToDate(expiryRaw),
    nationalite:     nationalite || null,
    sexe,
    alertes,
    check_digits_ok: checkDigitsOk,
  };
}

function extractMrzLines(ocrText: string): { line1: string; line2: string } | null {
  const lines = ocrText.split('\n').map((l) => l.trim()).filter((l) => l.length >= 30);
  const mrzPattern = /^[A-Z0-9<]{30,44}$/;
  for (let i = 0; i < lines.length - 1; i++) {
    const l1 = lines[i].replace(/\s/g, '');
    const l2 = lines[i + 1].replace(/\s/g, '');
    if (mrzPattern.test(l1) && mrzPattern.test(l2) && l1.startsWith('P')) {
      return { line1: l1, line2: l2 };
    }
  }
  return null;
}

function buildAlerts(mrz: MrzResult, dateRetour: string | null): string[] {
  const alertes = [...mrz.alertes];
  if (!mrz.date_expiration) {
    alertes.push("Date d'expiration du passeport illisible.");
    return alertes;
  }
  const expiry    = new Date(mrz.date_expiration);
  const today     = new Date();
  const retour    = dateRetour ? new Date(dateRetour) : null;
  const dateLimit = retour ? new Date(retour) : new Date(today);
  dateLimit.setMonth(dateLimit.getMonth() + 6);

  if (expiry < today) {
    alertes.push("CRITIQUE : Votre passeport est expiré !");
  } else if (expiry < dateLimit) {
    alertes.push(`AVERTISSEMENT : Passeport valide jusqu'au ${mrz.date_expiration}. La règle des 6 mois après le retour ne sera pas respectée.`);
  }
  return alertes;
}

// ─── Comparaison souple de noms (tolérance accents, tirets, casse) ──
function normalizeNameForCompare(name: string): string {
  return name
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Supprime les accents
    .replace(/[-'_\s]+/g, '')         // Supprime tirets, apostrophes, espaces
    .trim();
}

function namesMatch(mrzName: string | null, profileName: string | null): boolean {
  if (!mrzName || !profileName) return true; // Pas de données = pas de blocage
  return normalizeNameForCompare(mrzName) === normalizeNameForCompare(profileName);
}

// ─────────────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // ── 1. Authentification JWT ───────────────────────────────
  const authHeader = req.headers.get('Authorization') ?? '';
  const jwt = authHeader.replace('Bearer ', '').trim();

  if (!jwt) {
    return new Response(JSON.stringify({ error: 'Token d\'authentification manquant.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 401,
    });
  }

  // Initialiser client Supabase avec token utilisateur pour vérifier l'identité
  const supabaseUser = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  const { data: { user }, error: authError } = await supabaseUser.auth.getUser(jwt);

  if (authError || !user) {
    return new Response(JSON.stringify({ error: 'Token invalide ou expiré. Reconnectez-vous.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 401,
    });
  }

  const userId = user.id;

  try {
    const { image_base64, destination, date_retour, owner_type, companion_id, consent_declared } = await req.json();

    if (!GOOGLE_CLOUD_API_KEY) {
      console.error('[verify-passport] Erreur : GOOGLE_CLOUD_API_KEY non configurée.');
      throw new Error("Clé API Google Cloud Vision (GOOGLE_CLOUD_API_KEY) manquante dans les variables d'environnement de la fonction.");
    }
    if (!image_base64) {
      console.error('[verify-passport] Erreur : image_base64 manquante.');
      throw new Error("Aucune image (base64) fournie.");
    }

    // ── 2. Rate limiting : max 5 scans/24h par compte ───────
    const { count: scanCount } = await supabaseUser
      .from('passport_scan_logs')
      .select('*', { count: 'exact', head: true })
      .eq('userId', userId)
      .gte('scannedAt', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if ((scanCount ?? 0) >= MAX_SCANS_PER_DAY) {
      return new Response(JSON.stringify({
        error: `Limite de ${MAX_SCANS_PER_DAY} scans par jour atteinte. Réessayez demain.`,
        error_code: 'RATE_LIMIT_EXCEEDED',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 429,
      });
    }

    // Log de la tentative (avant l'appel Vision pour compter même les échecs)
    await supabaseUser.from('passport_scan_logs').insert({
      userId,
      success: false, // Mis à jour après si succès
      scannedAt: new Date().toISOString(),
    });

    // ── 3. Appel Google Cloud Vision API (OCR) ───────────────
    const visionResponse = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_CLOUD_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{
            image: { content: image_base64.replace(/^data:image\/[a-z]+;base64,/, '') },
            features: [{ type: "TEXT_DETECTION" }],
          }],
        }),
      }
    );

    if (!visionResponse.ok) {
      const errText = await visionResponse.text();
      console.error(`[verify-passport] Erreur Google Vision API:`, errText);
      throw new Error(`Erreur Google Vision API : ${errText}`);
    }

    const visionData = await visionResponse.json();
    const ocrText: string = visionData.responses[0]?.fullTextAnnotation?.text ?? '';

    // ── 4. Extraction et parsing MRZ ─────────────────────────
    const mrzLines = extractMrzLines(ocrText);
    if (!mrzLines) {
      return new Response(JSON.stringify({
        valide: false,
        alertes: ["Impossible de localiser la bande MRZ. Assurez-vous que le bas du passeport est visible et la mise au point correcte."],
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const mrz     = parseMRZ(mrzLines.line1, mrzLines.line2);
    const alertes = buildAlerts(mrz, date_retour ?? null);

    // ── 5. Détection doublon numéro de passeport ─────────────
    if (mrz.numero) {
      const { data: existingPassport } = await supabaseUser
        .from('passports')
        .select('id, userId')
        .eq('passportNumber', mrz.numero)
        .maybeSingle();

      if (existingPassport) {
        if (existingPassport.userId !== userId) {
          // Passeport déjà enregistré par un AUTRE compte → blocage strict
          return new Response(JSON.stringify({
            valide: false,
            error: "Ce numéro de passeport est déjà associé à un autre compte. Si c'est une erreur, contactez le support.",
            error_code: 'PASSPORT_ALREADY_REGISTERED',
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 409,
          });
        }
        // Même userId → mise à jour autorisée (re-scan du même passeport)
      }
    }

    // ── 6. Comparaison nom/profil (uniquement pour ownerType='self') ──
    const ownerType = owner_type ?? 'self';
    if (ownerType === 'self') {
      const { data: profile } = await supabaseUser
        .from('profiles')
        .select('"firstName", "lastName"')
        .eq('id', userId)
        .single();

      if (profile) {
        const lastNameMatch  = namesMatch(mrz.nom, profile.lastName);
        const firstNameMatch = namesMatch(mrz.prenom, profile.firstName);

        if (!lastNameMatch || !firstNameMatch) {
          // Non bloquant : alerte mais on continue
          alertes.push(
            "⚠️ Le nom sur ce passeport ne correspond pas exactement au profil enregistré. " +
            "Si ce passeport vous appartient, vous pouvez continuer. Sinon, vérifiez que vous scannez le bon document."
          );
        }
      }
    }

    // ── 7. Consentement obligatoire pour les proches ─────────
    if (ownerType !== 'self' && !consent_declared) {
      return new Response(JSON.stringify({
        valide: false,
        error: "Vous devez déclarer avoir obtenu le consentement du titulaire du passeport avant de continuer.",
        error_code: 'CONSENT_REQUIRED',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      });
    }

    // ── 8. Succès — mettre à jour le log ─────────────────────
    const { data: lastLog } = await supabaseUser
      .from('passport_scan_logs')
      .select('id')
      .eq('userId', userId)
      .order('scannedAt', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (lastLog?.id) {
      await supabaseUser
        .from('passport_scan_logs')
        .update({ success: true })
        .eq('id', lastLog.id);
    }

    return new Response(JSON.stringify({
      valide:           mrz.valide,
      numero:           mrz.numero,
      nom:              mrz.nom,
      prenom:           mrz.prenom,
      date_naissance:   mrz.date_naissance,
      date_expiration:  mrz.date_expiration,
      nationalite:      mrz.nationalite,
      sexe:             mrz.sexe,
      visa_requis:      false, // TODO: connecter table visa_rules
      type_visa:        null,
      alertes,
      check_digits_ok:  mrz.check_digits_ok,
      owner_type:       ownerType,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Erreur verify-passport:', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
