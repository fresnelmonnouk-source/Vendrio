import { corsHeaders } from "../_shared/cors.ts";
import {
  requireUser, serviceClient, errorResponse, readJsonBody, bodyErrorResponse, str,
} from "../_shared/auth.ts";

// SÉCURITÉ (audit E-1) : JWT obligatoire (getUser) ; `userId` du corps IGNORÉ (identité = JWT) ;
// quota par utilisateur AUTHENTIFIÉ ; image bornée ; clé Google en en-tête (pas dans l'URL) ;
// aucune erreur brute de Google renvoyée au client.

const GOOGLE_CLOUD_API_KEY = Deno.env.get('GOOGLE_CLOUD_API_KEY');

const MAX_SCANS_PER_DAY   = 20; // Augmenté pour les phases de test (5 -> 20)
const MAX_IMAGE_B64_CHARS = 5_600_000; // ~4 Mo décodés
const MAX_BODY_BYTES      = 6_000_000;
const DATE_RE             = /^\d{4}-\d{2}-\d{2}$/;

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

  if (req.method !== 'POST') return errorResponse(405, 'Méthode non autorisée.');

  // 1. Authentification AVANT toute lecture du corps ; l'identité vient du JWT.
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const userId = auth.user.id;

  // Client service_role : réservé aux journaux de scan / unicité, toujours filtré sur le userId du JWT.
  const supabaseUser = serviceClient();

  try {
    const body = await readJsonBody(req, MAX_BODY_BYTES);
    const image_base64 = typeof body.image_base64 === 'string' ? body.image_base64 : '';
    const date_retour = DATE_RE.test(str(body.date_retour, 10)) ? str(body.date_retour, 10) : null;
    const owner_type = str(body.owner_type, 30) || 'self';
    const consent_declared = body.consent_declared === true;
    // `userId`, `companion_id`, `destination` du corps : jamais utilisés pour l'identité ni l'autorisation.

    if (!GOOGLE_CLOUD_API_KEY) {
      console.error('[verify-passport] Erreur : GOOGLE_CLOUD_API_KEY non configurée.');
      return errorResponse(500, 'Service indisponible.', 'SERVER_MISCONFIGURED');
    }
    if (!image_base64) {
      return errorResponse(400, 'Aucune image fournie.', 'BAD_REQUEST');
    }
    if (image_base64.length > MAX_IMAGE_B64_CHARS) {
      return errorResponse(413, 'Image trop volumineuse (4 Mo maximum).', 'PAYLOAD_TOO_LARGE');
    }

    // ── 2. Rate limiting : max MAX_SCANS_PER_DAY scans/24h par compte authentifié ───────
    const { count: scanCount, error: countErr } = await supabaseUser
      .from('passport_scan_logs')
      .select('*', { count: 'exact', head: true })
      .eq('userId', userId)
      .gte('scannedAt', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if (countErr) {
      // Fail-closed : sans compteur fiable on ne lance pas un appel Vision facturé.
      console.error('[verify-passport] lecture quota:', countErr.message);
      return errorResponse(500, 'Une erreur est survenue.', 'INTERNAL');
    }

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
    const { data: logRow } = await supabaseUser.from('passport_scan_logs').insert({
      userId,
      success: false, // Mis à jour après si succès
      scannedAt: new Date().toISOString(),
    }).select('id').single();

    // ── 3. Appel Google Cloud Vision API (OCR) ───────────────
    const visionAbort = new AbortController();
    const visionTimeout = setTimeout(() => visionAbort.abort(), 25_000);

    let visionResponse: Response;
    try {
      visionResponse = await fetch(
        'https://vision.googleapis.com/v1/images:annotate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_CLOUD_API_KEY },
          signal: visionAbort.signal,
          body: JSON.stringify({
            requests: [{
              image: { content: image_base64.replace(/^data:image\/[a-z]+;base64,/, '') },
              features: [{ type: "TEXT_DETECTION" }],
            }],
          }),
        }
      );
    } catch (fetchErr: any) {
      clearTimeout(visionTimeout);
      if (fetchErr.name === 'AbortError') return errorResponse(504, 'Délai dépassé. Réessayez.', 'TIMEOUT');
      console.error('[verify-passport] fetch Vision:', fetchErr?.message);
      return errorResponse(502, "Le service d'analyse est indisponible. Réessayez.", 'UPSTREAM_ERROR');
    } finally {
      clearTimeout(visionTimeout);
    }

    if (!visionResponse.ok) {
      const errText = await visionResponse.text();
      console.error(`[verify-passport] Erreur Google Vision API (${visionResponse.status}):`, errText.slice(0, 300));
      return errorResponse(502, "Le service d'analyse est indisponible. Réessayez.", 'UPSTREAM_ERROR');
    }

    const visionData = await visionResponse.json();
    const ocrText: string = visionData.responses?.[0]?.fullTextAnnotation?.text ?? '';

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
    const ownerType = owner_type;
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
    if (logRow?.id) {
      await supabaseUser
        .from('passport_scan_logs')
        .update({ success: true })
        .eq('id', logRow.id)
        .eq('userId', userId);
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
    const bodyErr = bodyErrorResponse(error);
    if (bodyErr) return bodyErr;
    console.error('[verify-passport]', error?.message ?? error);
    return errorResponse(500, 'Une erreur est survenue. Réessayez.', 'INTERNAL');
  }
});
