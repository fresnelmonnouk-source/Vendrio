-- ─────────────────────────────────────────────────────────────
-- BOOKINGS — Réservations Duffel (vols + hôtels)
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS bookings (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "userId"        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type            text NOT NULL CHECK (type IN ('flight', 'hotel')),
  "duffelOrderId" text NOT NULL UNIQUE,
  status          text NOT NULL DEFAULT 'confirmed',
  "totalAmount"   numeric(10,2),
  currency        text DEFAULT 'EUR',

  -- Vols
  origin          text,
  destination     text,
  "departureAt"   timestamptz,
  "arrivalAt"     timestamptz,

  -- Hôtels
  "hotelName"     text,
  "checkIn"       date,
  "checkOut"      date,

  -- Données brutes Duffel (billets, détails passagers, etc.)
  "rawData"       jsonb,

  "createdAt"     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_bookings" ON bookings
  FOR ALL USING (auth.uid() = "userId");

-- Index pour les requêtes fréquentes
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings ("userId");
CREATE INDEX IF NOT EXISTS idx_bookings_type ON bookings (type);
