import { supabase, ensureSession } from './supabase';

// ── Types ────────────────────────────────────────────────────────────────────

export interface FlightOffer {
  id: string;
  total_amount: string;
  total_currency: string;
  base_amount: string;
  tax_amount: string;
  slices: FlightSlice[];
  passengers: { id: string; type: string }[];
  conditions: { change_before_departure?: { allowed: boolean }; refund_before_departure?: { allowed: boolean } };
}

export interface FlightSlice {
  id: string;
  origin: { iata_code: string; name: string; city_name: string };
  destination: { iata_code: string; name: string; city_name: string };
  duration: string;
  segments: FlightSegment[];
}

export interface FlightSegment {
  id: string;
  departing_at: string;
  arriving_at: string;
  origin: { iata_code: string; name: string };
  destination: { iata_code: string; name: string };
  operating_carrier: { name: string; iata_code: string; logo_symbol_url?: string };
  aircraft?: { name: string };
  duration: string;
}

export interface StayResult {
  id: string;
  accommodation: {
    id: string;
    name: string;
    rating: number;
    photos: { url: string }[];
    location: { address: { line_one: string; city: string }; geographic: { latitude: number; longitude: number } };
    amenities: { type: string }[];
  };
  cheapest_rate_total_amount: string;
  cheapest_rate_currency: string;
  rates: StayRate[];
}

export interface StayRate {
  id: string;
  total_amount: string;
  total_currency: string;
  conditions: { cancellation?: { allowed: boolean; before?: string } };
  board_type: string;
  room_type: { name: string; beds: { type: string; count: number }[] };
}

export interface Booking {
  id: string;
  userId: string;
  voyageId?: string;
  type: 'flight' | 'hotel';
  duffelOrderId: string;
  status: string;
  totalAmount: number;
  currency: string;
  origin?: string;
  destination?: string;
  departureAt?: string;
  arrivalAt?: string;
  hotelName?: string;
  checkIn?: string;
  checkOut?: string;
  rawData: any;
  createdAt: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const call = async (action: string, params: Record<string, unknown>): Promise<any> => {
  const session = await ensureSession();
  const userId = session?.user?.id;

  const { data, error } = await supabase.functions.invoke('duffel', {
    body: { action, userId, ...params },
  });

  if (error) {
    let message: string = error.message ?? 'Erreur appel serveur';
    let status = 0;
    try {
      status = (error as any).context?.status ?? 0;
      const body = await (error as any).context?.json?.();
      if (body?.error) message = body.error;
      else if (body?.message) message = body.message;
    } catch {}
    console.error(`[DuffelService] ${action} → HTTP ${status}:`, message);
    throw new Error(status ? `Erreur ${status} : ${message}` : message);
  }

  return data;
};

// ── Service ──────────────────────────────────────────────────────────────────

export const duffelService = {
  // Vols
  async searchFlights(params: {
    origin: string;
    destination: string;
    departureDate: string;
    returnDate?: string;
    passengers?: number;
    cabinClass?: 'economy' | 'premium_economy' | 'business' | 'first';
  }): Promise<{ offerRequestId: string; offers: FlightOffer[] }> {
    return call('search_flights', params);
  },

  async bookFlight(params: {
    offerId: string;
    passengers: {
      id: string;
      given_name: string;
      family_name: string;
      born_on: string;
      email: string;
      phone_number: string;
      gender: 'male' | 'female' | 'm' | 'f';
      title: 'mr' | 'ms' | 'mrs' | 'miss' | 'dr';
    }[];
    amount: string;
    currency?: string;
    voyageId?: string;
  }): Promise<Booking> {
    return call('book_flight', params);
  },

  // Hôtels
  async searchStays(params: {
    checkIn: string;
    checkOut: string;
    guests?: number;
    rooms?: number;
    iataCode?: string;
    lat?: number;
    lng?: number;
  }): Promise<StayResult[]> {
    return call('search_stays', params);
  },

  async getStayQuote(rateId: string): Promise<any> {
    return call('get_stay_quote', { rateId });
  },

  async bookStay(params: {
    quoteId: string;
    guests: { given_name: string; family_name: string; born_on: string; email: string; phone_number: string }[];
    accommodation: { special_requests?: string };
    amount: string;
    currency?: string;
    checkIn: string;
    checkOut: string;
  }): Promise<Booking> {
    return call('book_stay', params);
  },

  // Réservations
  async listBookings(): Promise<Booking[]> {
    return call('list_bookings', {});
  },

  async getBooking(bookingId: string): Promise<Booking> {
    return call('get_booking', { bookingId });
  },

  // Helpers formatage
  formatDuration(iso: string): string {
    const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
    if (!m) return iso;
    const h = m[1] ? `${m[1]}h` : '';
    const min = m[2] ? `${m[2]}m` : '';
    return `${h}${min}`.trim();
  },

  formatDate(iso: string, opts?: Intl.DateTimeFormatOptions): string {
    return new Date(iso).toLocaleDateString('fr-FR', opts || { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  },
};
