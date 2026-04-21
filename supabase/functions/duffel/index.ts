import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const DUFFEL_API_KEY   = Deno.env.get('DUFFEL_API_KEY')!;
const SUPABASE_URL     = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const DUFFEL_BASE      = 'https://api.duffel.com';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE);

const duffel = async (method: string, path: string, body?: unknown) => {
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
    throw new Error(res.ok
      ? `Réponse inattendue Duffel : ${text.slice(0, 120)}`
      : `Duffel ${res.status} : ${text.slice(0, 120)}`);
  }
  if (!res.ok) {
    const err = parsed.errors?.[0];
    const requestId = err?.request_id || parsed.meta?.request_id || '';
    const msg = err?.message || `Duffel error ${res.status}`;
    throw new Error(requestId ? `${msg} [request_id: ${requestId}]` : msg);
  }
  return parsed.data;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { action, userId, ...params } = await req.json();

    // ── PING (diagnostic) ────────────────────────────────────────────────────
    if (action === 'ping') {
      const duffelKey = Deno.env.get('DUFFEL_API_KEY') ?? '';
      return json({
        ok: true,
        duffelKeySet: duffelKey.length > 0,
        duffelKeyPrefix: duffelKey.slice(0, 14) || 'NOT_SET',
        supabaseUrlSet: !!Deno.env.get('SUPABASE_URL'),
        serviceKeySet: !!Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
      });
    }

    // ── VOLS ────────────────────────────────────────────────────────────────

    if (action === 'search_flights') {
      // params: origin, destination, departureDate, returnDate?, passengers, cabinClass
      const offerRequest = await duffel('POST', '/air/offer_requests', {
        slices: [
          { origin: params.origin, destination: params.destination, departure_date: params.departureDate },
          ...(params.returnDate ? [{
            origin: params.destination, destination: params.origin, departure_date: params.returnDate,
          }] : []),
        ],
        passengers: Array.from({ length: params.passengers || 1 }, () => ({ type: 'adult' })),
        cabin_class: params.cabinClass || 'economy',
        return_offers: false,
      });

      const offers = await duffel('GET', `/air/offers?offer_request_id=${offerRequest.id}&limit=10&sort=total_amount`);
      return json({ offerRequestId: offerRequest.id, offers });
    }

    if (action === 'book_flight') {
      // Re-fetch the offer to get the latest pricing (Duffel requirement)
      const freshOffer = await duffel('GET', `/air/offers/${params.offerId}`);

      const normalizedPassengers = params.passengers.map((p: any) => ({
        ...p,
        gender: p.gender === 'male' ? 'm' : p.gender === 'female' ? 'f' : p.gender,
      }));
      const order = await duffel('POST', '/air/orders', {
        selected_offers: [params.offerId],
        passengers: normalizedPassengers,
        payments: [{ type: 'balance', currency: freshOffer.total_currency, amount: freshOffer.total_amount }],
        type: 'instant',
      });

      // Stocker en base
      const { data: booking } = await supabase.from('bookings').insert({
        userId,
        voyageId: params.voyageId ?? null,
        type: 'flight',
        duffelOrderId: order.id,
        status: order.booking_status,
        totalAmount: order.total_amount,
        currency: order.total_currency,
        origin: order.slices?.[0]?.origin?.iata_code,
        destination: order.slices?.[0]?.destination?.iata_code,
        departureAt: order.slices?.[0]?.segments?.[0]?.departing_at,
        arrivalAt: order.slices?.[0]?.segments?.at(-1)?.arriving_at,
        rawData: order,
      }).select().single();

      return json(booking);
    }

    // ── HÔTELS ──────────────────────────────────────────────────────────────

    if (action === 'search_stays') {
      // params: location (lat/lng or IATA), checkIn, checkOut, guests, rooms
      const results = await duffel('POST', '/stays/search', {
        check_in_date: params.checkIn,
        check_out_date: params.checkOut,
        rooms: params.rooms || 1,
        guests: [{ type: 'adult', count: params.guests || 1 }],
        location: params.iataCode
          ? { type: 'iata_city_code', iata_city_code: params.iataCode }
          : { type: 'geographic', geographic: { latitude: params.lat, longitude: params.lng, radius: 5 } },
      });
      return json(results);
    }

    if (action === 'get_stay_quote') {
      // params: rateId
      const quote = await duffel('POST', '/stays/quotes', { rate_id: params.rateId });
      return json(quote);
    }

    if (action === 'book_stay') {
      // params: quoteId, guest (details), paymentToken
      const booking = await duffel('POST', '/stays/bookings', {
        quote_id: params.quoteId,
        guests: params.guests,
        accommodation: params.accommodation,
        payment: { type: 'balance', currency: params.currency || 'EUR', amount: params.amount },
      });

      const { data: saved } = await supabase.from('bookings').insert({
        userId,
        type: 'hotel',
        duffelOrderId: booking.id,
        status: booking.status,
        totalAmount: booking.total_amount,
        currency: booking.total_currency,
        hotelName: booking.accommodation?.name,
        checkIn: params.checkIn,
        checkOut: params.checkOut,
        rawData: booking,
      }).select().single();

      return json(saved);
    }

    // ── RÉCUPÉRER UNE RÉSERVATION ────────────────────────────────────────────

    if (action === 'get_booking') {
      const { data: booking } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', params.bookingId)
        .eq('userId', userId)
        .single();
      return json(booking);
    }

    if (action === 'list_bookings') {
      const { data: bookings } = await supabase
        .from('bookings')
        .select('*')
        .eq('userId', userId)
        .order('createdAt', { ascending: false });
      return json(bookings || []);
    }

    throw new Error(`Action inconnue: ${action}`);

  } catch (err: any) {
    console.error('[duffel]', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});

const json = (data: unknown) =>
  new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
