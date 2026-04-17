import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const GOOGLE_CLOUD_API_KEY = Deno.env.get('GOOGLE_CLOUD_API_KEY');

// ─────────────────────────────────────────────────────────────
// Parseur MRZ (Machine Readable Zone) — Format TD3 (passeport)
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
  const mm = s.slice(2, 4);
  const dd = s.slice(4, 6);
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

  // Nettoyage : supprimer espaces parasites, garder uniquement A-Z0-9<
  const l1 = line1.replace(/[^A-Z0-9<]/g, '').padEnd(44, '<').slice(0, 44);
  const l2 = line2.replace(/[^A-Z0-9<]/g, '').padEnd(44, '<').slice(0, 44);

  // Ligne 1
  // [0]    = Type de document (P)
  // [1]    = Sous-type
  // [2-4]  = Pays émetteur (3 chars)
  // [5-43] = Noms (séparés par <<)
  const nameField = l1.slice(5, 44);
  const nameParts = nameField.split('<<');
  const nom    = nameParts[0] ? cleanMrzName(nameParts[0]) : null;
  const prenom = nameParts[1] ? cleanMrzName(nameParts[1]) : null;

  // Ligne 2
  // [0-8]  = Numéro de document (9 chars)
  // [9]    = Chiffre de contrôle numéro
  // [10-12]= Nationalité
  // [13-18]= Date de naissance (YYMMDD)
  // [19]   = Chiffre de contrôle naissance
  // [20]   = Sexe (M/F/<)
  // [21-26]= Date d'expiration (YYMMDD)
  // [27]   = Chiffre de contrôle expiration
  // [28-41]= Numéro personnel optionnel
  // [42]   = Chiffre de contrôle personnel
  // [43]   = Chiffre de contrôle composite

  const docNumber     = l2.slice(0, 9).replace(/<+$/, '');
  const docCheckDigit = parseInt(l2[9]);
  const nationalite   = l2.slice(10, 13).replace(/<+$/, '');
  const dobRaw        = l2.slice(13, 19);
  const dobCheck      = parseInt(l2[19]);
  const sexe          = l2[20] === 'M' ? 'M' : l2[20] === 'F' ? 'F' : null;
  const expiryRaw     = l2.slice(21, 27);
  const expiryCheck   = parseInt(l2[27]);

  // Vérification des chiffres de contrôle
  const docCheckOk    = mrzCheckDigit(l2.slice(0, 9)) === docCheckDigit;
  const dobCheckOk    = mrzCheckDigit(dobRaw) === dobCheck;
  const expiryCheckOk = mrzCheckDigit(expiryRaw) === expiryCheck;
  const checkDigitsOk = docCheckOk && dobCheckOk && expiryCheckOk;

  if (!docCheckOk)    alertes.push("Chiffre de contrôle du numéro de passeport invalide.");
  if (!dobCheckOk)    alertes.push("Chiffre de contrôle de la date de naissance invalide.");
  if (!expiryCheckOk) alertes.push("Chiffre de contrôle de la date d'expiration invalide.");

  const dateExpiration = mrzToDate(expiryRaw);
  const dateNaissance  = mrzToDate(dobRaw);

  return {
    valide: checkDigitsOk && !!docNumber,
    numero: docNumber || null,
    nom,
    prenom,
    date_naissance: dateNaissance,
    date_expiration: dateExpiration,
    nationalite: nationalite || null,
    sexe,
    alertes,
    check_digits_ok: checkDigitsOk,
  };
}

function extractMrzLines(ocrText: string): { line1: string; line2: string } | null {
  // Cherche 2 lignes consécutives de 44 caractères MRZ valides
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

  const expiry  = new Date(mrz.date_expiration);
  const today   = new Date();
  const retour  = dateRetour ? new Date(dateRetour) : null;

  // Validité 6 mois après la date de retour (règle OACI)
  const dateLimit = retour ? new Date(retour) : new Date(today);
  dateLimit.setMonth(dateLimit.getMonth() + 6);

  if (expiry < today) {
    alertes.push("CRITIQUE : Votre passeport est expiré !");
  } else if (expiry < dateLimit) {
    alertes.push(`AVERTISSEMENT : Votre passeport expire le ${mrz.date_expiration}. La règle des 6 mois de validité après retour ne sera pas respectée.`);
  }

  return alertes;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { image_base64, destination, date_retour, nationalite } = await req.json();

    if (!GOOGLE_CLOUD_API_KEY) {
      throw new Error("Missing GOOGLE_CLOUD_API_KEY environment variable. Cannot call Vision API.");
    }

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

    const visionData    = await visionResponse.json();
    const textAnnotation: string = visionData.responses[0]?.fullTextAnnotation?.text || "";

    // Extraction des lignes MRZ depuis le texte OCR
    const mrzLines = extractMrzLines(textAnnotation);

    if (!mrzLines) {
      return new Response(JSON.stringify({
        valide: false,
        alertes: ["Impossible de localiser la bande MRZ dans l'image. Assurez-vous que le bas du passeport est visible et la mise au point correcte."],
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const mrz     = parseMRZ(mrzLines.line1, mrzLines.line2);
    const alertes = buildAlerts(mrz, date_retour);

    return new Response(JSON.stringify({
      valide:           mrz.valide,
      numero:           mrz.numero,
      nom:              mrz.nom,
      prenom:           mrz.prenom,
      date_naissance:   mrz.date_naissance,
      date_expiration:  mrz.date_expiration,
      nationalite:      mrz.nationalite || nationalite || null,
      sexe:             mrz.sexe,
      visa_requis:      destination === 'Japon' ? false : true,
      type_visa:        null,
      alertes,
      check_digits_ok:  mrz.check_digits_ok,
    }), {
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
