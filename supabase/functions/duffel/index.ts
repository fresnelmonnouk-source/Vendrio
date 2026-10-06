import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";
import {
  requireUser, serviceClient, jsonResponse, errorResponse, readJsonBody, bodyErrorResponse,
  str, int, rateLimit,
} from "../_shared/auth.ts";

// SÉCURITÉ (audit C-3) :
//  - authentification obligatoire (JWT vérifié par getUser) ; `userId` du corps IGNORÉ.
//  - action `ping` supprimée (divulguait un préfixe de la clé Duffel).
//  - montants relus côté serveur (jamais pris du client) ; plafonds par commande / par jour.
//  - passagers : liste blanche de champs, 1 à 9.
//  - erreurs génériques côté client, détail dans console.error.

const DUFFEL_API_KEY = Deno.env.get('DUFFEL_API_KEY');
const DUFFEL_BASE    = 'https://api.duffel.com';

// Plafonds de dépense (optionnels, posés en secrets). Fail-safe : valeurs par défaut prudentes.
const MAX_ORDER_AMOUNT       = Number(Deno.env.get('DUFFEL_MAX_ORDER_AMOUNT') ?? '0');      // 0 = pas de plafond par commande
const MAX_BOOKINGS_PER_DAY   = Number(Deno.env.get('DUFFEL_MAX_BOOKINGS_PER_DAY') ?? '3');
const MAX_BODY_BYTES         = 64 * 1024;

const admin = serviceClient(); // service_role : réservé aux écritures `bookings` APRÈS requireUser

class SafeError extends Error {
  constructor(public status: number, public publicMessage: string, public code: string, detail?: string) {
    super(detail ?? publicMessage);
  }
}

const duffel = async (method: string, path: string, body?: unknown) => {
  if (!DUFFEL_API_KEY) throw new SafeError(500, 'Service indisponible.', 'SERVER_MISCONFIGURED', 'DUFFEL_API_KEY manquante');
  const res = await fetch(`${DUFFEL_BASE}${path}`, {
    method,
    headers: {
      'Authorization': `Bearer ${DUFFEL_API_KEY}`,
      'Duffel-Version': 'v2',
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: body ? JSON.stringify({ data: body }) : undefined,
  });
  const text = await res.text();
  let parsed: any;
  try { parsed = JSON.parse(text); } catch {
    throw new SafeError(502, 'Le fournisseur de réservation est indisponible. Réessayez.', 'UPSTREAM_ERROR',
      `Duffel réponse non JSON (${res.status}) : ${text.slice(0, 120)}`);
  }
  if (!res.ok) {
    const err = parsed.errors?.[0];
    const requestId = err?.request_id || parsed.meta?.request_id || '';
    // Détail complet UNIQUEMENT dans les logs serveur.
    throw new SafeError(502, "La réservation n'a pas pu aboutir. Relancez une recherche pour obtenir de nouvelles offres.",
      'UPSTREAM_ERROR', `Duffel ${res.status} ${err?.type ?? ''} ${err?.message ?? ''} [request_id: ${requestId}]`);
  }
  return parsed.data;
};

// ── Validation ────────────────────────────────────────────────
const IATA_RE   = /^[A-Za-z]{3}$/;
const DATE_RE   = /^\d{4}-\d{2}-\d{2}$/;
const OFFER_RE  = /^off_[A-Za-z0-9_]{4,80}$/;
const QUOTE_RE  = /^quo_[A-Za-z0-9_]{4,80}$/;
const UUID_RE   = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CABINS    = ['economy', 'premium_economy', 'business', 'first'];
const TITLES    = ['mr', 'ms', 'mrs', 'miss', 'dr'];

const bad = (msg = 'Paramètres invalides.') => new SafeError(400, msg, 'BAD_REQUEST');

function normalizePassenger(p: any) {
  if (!p || typeof p !== 'object') throw bad('Passager invalide.');
  const gender = p.gender === 'male' ? 'm' : p.gender === 'female' ? 'f' : p.gender;
  if (gender !== 'm' && gender !== 'f') throw bad('Passager invalide.');
  const title = str(p.title, 5).toLowerCase();
  if (!TITLES.includes(title)) throw bad('Passager invalide.');
  const born_on = str(p.born_on, 10);
  if (!DATE_RE.test(born_on)) throw bad('Passager invalide.');
  const id = str(p.id, 60);
  const given_name = str(p.given_name, 60);
  const family_name = str(p.family_name, 60);
  const email = str(p.email, 120);
  const phone_number = str(p.phone_number, 25);
  if (!id || !given_name || !family_name || !email.includes('@') || !phone_number) throw bad('Passager invalide.');
  // Liste blanche : aucun autre champ n'est transmis à Duffel.
  return { id, given_name, family_name, born_on, email, phone_number, gender, title };
}

const sameAmount = (a: unknown, b: unknown) => {
  const x = Number(a), y = Number(b);
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) < 0.01;
};

/** Enregistre la réservation. Ne lève jamais : le paiement est déjà fait, on ne doit pas perdre la trace. */
async function saveBooking(row: Record<string, unknown>, orderIdForLogs: string) {
  const { data, error } = await admin.from('bookings').insert(row).select().single();
  if (error || !data) {
    // Billet payé mais non enregistré : à réconcilier à la main (alerte via les logs).
    console.error(`[duffel] ALERTE RÉCONCILIATION : commande ${orderIdForLogs} payée mais insert bookings en échec :`, error?.message);
    return null;
  }
  return data;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse(405, 'Méthode non autorisée.');

  // 1. Authentification AVANT toute lecture du corps.
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const userId = auth.user.id; // seule source d'identité

  try {
    const body = await readJsonBody(req, MAX_BODY_BYTES);
    const action = str(body.action, 40);
    const { userId: _ignored, action: _a, ...params } = body; // `userId` du corps volontairement ignoré

    // ── VOLS ──────────────────────────────────────────────────

    if (action === 'search_flights') {
      if (!rateLimit(`duffel:search:${userId}`, 30, 60_000)) throw new SafeError(429, 'Trop de recherches, patientez un instant.', 'RATE_LIMIT');
      const origin = str(params.origin, 3).toUpperCase();
      const destination = str(params.destination, 3).toUpperCase();
      const departureDate = str(params.departureDate, 10);
      const returnDate = params.returnDate ? str(params.returnDate, 10) : '';
      const cabin = params.cabinClass ? str(params.cabinClass, 20) : 'economy';
      const nbPax = int(params.passengers ?? 1, 1, 9, 0);
      if (!IATA_RE.test(origin) || !IATA_RE.test(destination) || !DATE_RE.test(departureDate)
        || (returnDate && !DATE_RE.test(returnDate)) || !CABINS.includes(cabin) || !nbPax) throw bad();

      const offerRequest = await duffel('POST', '/air/offer_requests', {
        slices: [
          { origin, destination, departure_date: departureDate },
          ...(returnDate ? [{ origin: destination, destination: origin, departure_date: returnDate }] : []),
        ],
        passengers: Array.from({ length: nbPax }, () => ({ type: 'adult' })),
        cabin_class: cabin,
        return_offers: false,
      });
      const offers = await duffel('GET', `/air/offers?offer_request_id=${encodeURIComponent(offerRequest.id)}&limit=10&sort=total_amount`);
      return jsonResponse({ offerRequestId: offerRequest.id, offers });
    }

    if (action === 'book_flight') {
      const offerId = str(params.offerId, 100);
      if (!OFFER_RE.test(offerId)) throw bad();
      if (!Array.isArray(params.passengers) || params.passengers.length < 1 || params.passengers.length > 9) throw bad('Passagers invalides.');
      const passengers = params.passengers.map(normalizePassenger);

      // Plafond quotidien (anti-abus d'un compte compromis) — lu en base, pas du client.
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const { count } = await admin.from('bookings').select('id', { count: 'exact', head: true })
        .eq('userId', userId).gte('createdAt', since);
      if ((count ?? 0) >= MAX_BOOKINGS_PER_DAY) throw new SafeError(429, 'Limite de réservations quotidienne atteinte.', 'DAILY_LIMIT');

      // Prix relu côté serveur (le montant du client n'est JAMAIS utilisé pour le paiement).
      const freshOffer = await duffel('GET', `/air/offers/${offerId}`);
      if (MAX_ORDER_AMOUNT > 0 && Number(freshOffer.total_amount) > MAX_ORDER_AMOUNT) {
        throw new SafeError(403, 'Montant au-dessus du plafond autorisé.', 'AMOUNT_CAP', `offre ${offerId} ${freshOffer.total_amount} > plafond`);
      }
      // Si le client annonce un montant, il doit correspondre : protège l'utilisateur d'un changement de prix.
      if (params.amount !== undefined && !sameAmount(params.amount, freshOffer.total_amount)) {
        throw new SafeError(409, 'Le prix de cette offre a changé. Relancez une recherche.', 'PRICE_CHANGED');
      }
      if (Array.isArray(freshOffer.passengers) && freshOffer.passengers.length !== passengers.length) throw bad('Passagers invalides.');

      const order = await duffel('POST', '/air/orders', {
        selected_offers: [offerId],
        passengers,
        payments: [{ type: 'balance', currency: freshOffer.total_currency, amount: freshOffer.total_amount }],
        type: 'instant',
      });

      // NB : `voyageId` n'existe PAS dans la table `bookings` (20260418_bookings.sql) : retiré de l'insert.
      // Si le rattachement à un voyage est voulu, il faut une migration (colonne) — décision fondateur.
      const booking = await saveBooking({
        userId,
        type: 'flight',
        duffelOrderId: order.id,
        status: order.booking_status ?? 'confirmed',
        totalAmount: order.total_amount,
        currency: order.total_currency,
        origin: order.slices?.[0]?.origin?.iata_code,
        destination: order.slices?.[0]?.destination?.iata_code,
        departureAt: order.slices?.[0]?.segments?.[0]?.departing_at,
        arrivalAt: order.slices?.[0]?.segments?.at(-1)?.arriving_at,
        rawData: order,
      }, order.id);

      // Ne renvoie jamais `null` après un paiement : l'utilisateur voit au moins sa commande.
      return jsonResponse(booking ?? {
        id: null, persisted: false, type: 'flight', duffelOrderId: order.id,
        status: order.booking_status ?? 'confirmed', totalAmount: order.total_amount, currency: order.total_currency,
      });
    }

    // ── HÔTELS ────────────────────────────────────────────────

    if (action === 'search_stays') {
      if (!rateLimit(`duffel:search:${userId}`, 30, 60_000)) throw new SafeError(429, 'Trop de recherches, patientez un instant.', 'RATE_LIMIT');
      const checkIn = str(params.checkIn, 10);
      const checkOut = str(params.checkOut, 10);
      if (!DATE_RE.test(checkIn) || !DATE_RE.test(checkOut)) throw bad();
      const rooms = int(params.rooms ?? 1, 1, 5, 0);
      const guests = int(params.guests ?? 1, 1, 9, 0);
      if (!rooms || !guests) throw bad();

      let location: Record<string, unknown>;
      if (params.iataCode) {
        const code = str(params.iataCode, 3).toUpperCase();
        if (!IATA_RE.test(code)) throw bad();
        location = { type: 'iata_city_code', iata_city_code: code };
      } else {
        const lat = Number(params.lat), lng = Number(params.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw bad();
        location = { type: 'geographic', geographic: { latitude: lat, longitude: lng, radius: 5 } };
      }
      const results = await duffel('POST', '/stays/search', {
        check_in_date: checkIn,
        check_out_date: checkOut,
        rooms,
        guests: [{ type: 'adult', count: guests }],
        location,
      });
      return jsonResponse(results);
    }

    if (action === 'get_stay_quote') {
      const rateId = str(params.rateId, 100);
      if (!/^[A-Za-z0-9_]{4,100}$/.test(rateId)) throw bad();
      const quote = await duffel('POST', '/stays/quotes', { rate_id: rateId });
      return jsonResponse(quote);
    }

    if (action === 'book_stay') {
      const quoteId = str(params.quoteId, 100);
      if (!QUOTE_RE.test(quoteId)) throw bad();
      const checkIn = str(params.checkIn, 10);
      const checkOut = str(params.checkOut, 10);
      if (!DATE_RE.test(checkIn) || !DATE_RE.test(checkOut)) throw bad();
      if (!Array.isArray(params.guests) || params.guests.length < 1 || params.guests.length > 9) throw bad('Voyageurs invalides.');
      const guests = params.guests.map((g: any) => {
        if (!g || typeof g !== 'object') throw bad('Voyageur invalide.');
        const given_name = str(g.given_name, 60), family_name = str(g.family_name, 60);
        const born_on = str(g.born_on, 10), email = str(g.email, 120), phone_number = str(g.phone_number, 25);
        if (!given_name || !family_name || !DATE_RE.test(born_on) || !email.includes('@') || !phone_number) throw bad('Voyageur invalide.');
        return { given_name, family_name, born_on, email, phone_number };
      });
      const special = str(params.accommodation?.special_requests, 300);

      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const { count } = await admin.from('bookings').select('id', { count: 'exact', head: true })
        .eq('userId', userId).gte('createdAt', since);
      if ((count ?? 0) >= MAX_BOOKINGS_PER_DAY) throw new SafeError(429, 'Limite de réservations quotidienne atteinte.', 'DAILY_LIMIT');

      // Montant et devise relus CÔTÉ SERVEUR depuis le devis Duffel (jamais params.amount / params.currency).
      // À VÉRIFIER en sandbox Duffel : existence de GET /stays/quotes/{id}. Sinon on échoue FERMÉ (pas de paiement).
      const fresh = await duffel('GET', `/stays/quotes/${quoteId}`);
      const amount = fresh?.total_amount;
      const currency = fresh?.total_currency;
      if (!amount || !currency) throw new SafeError(502, "Le devis n'est plus disponible. Relancez une recherche.", 'UPSTREAM_ERROR', 'devis sans montant');
      if (MAX_ORDER_AMOUNT > 0 && Number(amount) > MAX_ORDER_AMOUNT) {
        throw new SafeError(403, 'Montant au-dessus du plafond autorisé.', 'AMOUNT_CAP', `devis ${quoteId} ${amount} > plafond`);
      }
      if (params.amount !== undefined && !sameAmount(params.amount, amount)) {
        throw new SafeError(409, 'Le prix a changé. Relancez une recherche.', 'PRICE_CHANGED');
      }

      const booking = await duffel('POST', '/stays/bookings', {
        quote_id: quoteId,
        guests,
        accommodation: { special_requests: special || undefined },
        payment: { type: 'balance', currency, amount },
      });

      const saved = await saveBooking({
        userId,
        type: 'hotel',
        duffelOrderId: booking.id,
        status: booking.status ?? 'confirmed',
        totalAmount: booking.total_amount,
        currency: booking.total_currency,
        hotelName: booking.accommodation?.name,
        checkIn,
        checkOut,
        rawData: booking,
      }, booking.id);

      return jsonResponse(saved ?? {
        id: null, persisted: false, type: 'hotel', duffelOrderId: booking.id,
        status: booking.status ?? 'confirmed', totalAmount: booking.total_amount, currency: booking.total_currency,
      });
    }

    // ── LECTURE DES RÉSERVATIONS (toujours filtrées par l'identité du JWT) ───

    if (action === 'get_booking') {
      const bookingId = str(params.bookingId, 40);
      if (!UUID_RE.test(bookingId)) throw bad();
      // Client lié au JWT : la RLS (own_bookings) s'ajoute au filtre explicite.
      const { data: booking } = await auth.client
        .from('bookings').select('*').eq('id', bookingId).eq('userId', userId).maybeSingle();
      return jsonResponse(booking ?? null);
    }

    if (action === 'list_bookings') {
      const { data: bookings } = await auth.client
        .from('bookings').select('*').eq('userId', userId)
        .order('createdAt', { ascending: false }).limit(100);
      return jsonResponse(bookings ?? []);
    }

    throw bad('Action inconnue.');

  } catch (err: any) {
    const bodyErr = bodyErrorResponse(err);
    if (bodyErr) return bodyErr;
    if (err instanceof SafeError) {
      console.error(`[duffel] ${err.code} user=${userId}:`, err.message);
      return errorResponse(err.status, err.publicMessage, err.code);
    }
    console.error('[duffel] erreur inattendue:', err?.message ?? err);
    return errorResponse(500, 'Une erreur est survenue. Réessayez plus tard.', 'INTERNAL');
  }
});
