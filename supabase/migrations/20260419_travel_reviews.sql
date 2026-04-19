-- ─────────────────────────────────────────────────────────────
-- Migration : travel_reviews
-- Base de données des retours d'expérience réels des voyageurs
-- ─────────────────────────────────────────────────────────────

create table if not exists travel_reviews (
  id                    uuid primary key default uuid_generate_v4(),
  "voyageId"            uuid references voyages(id) on delete set null,
  "userId"              uuid not null references auth.users(id) on delete cascade,

  -- Destination
  destination           text not null,
  countries             text[] not null default '{}',
  "travelMonth"         int check ("travelMonth" between 1 and 12),
  "travelYear"          int,
  "durationDays"        int,
  "travelerCount"       int,
  "voyageType"          text check ("voyageType" in ('solo','couple','family','friends')),

  -- NPS
  "npsScore"            int not null check ("npsScore" between 1 and 10),

  -- Ratings détaillés (1-5)
  "ratingProgramme"     int check ("ratingProgramme" between 1 and 5),
  "ratingHebergement"   int check ("ratingHebergement" between 1 and 5),
  "ratingTransport"     int check ("ratingTransport" between 1 and 5),
  "ratingSecurite"      int check ("ratingSecurite" between 1 and 5),
  "ratingRapportQualite" int check ("ratingRapportQualite" between 1 and 5),

  -- Budget réel
  "budgetEstime"        numeric,
  "budgetReel"          numeric,
  "budgetCurrency"      text not null default 'EUR',
  "budgetParJour"       numeric generated always as (
    case when "budgetReel" is not null and "durationDays" > 0
    then round("budgetReel" / "durationDays", 2) end
  ) stored,

  -- Lieux & conseils (données réelles terrain)
  "topPlaces"           text[] not null default '{}',   -- incontournables
  "flops"               text[] not null default '{}',   -- mauvaises surprises
  "hiddenGems"          text[] not null default '{}',   -- coups de cœur cachés
  "practicalTips"       text,                           -- conseils libres
  "bestSeason"          text check ("bestSeason" in ('printemps','ete','automne','hiver','toute_annee')),
  "wouldReturn"         boolean,

  -- Témoignage
  testimonial           text,
  "testimonialAi"       text,
  "isAiReformulated"    boolean not null default false,

  -- Publication
  "isPublished"         boolean not null default true,
  "publishedAt"         timestamptz default now(),
  "createdAt"           timestamptz not null default now(),
  "updatedAt"           timestamptz not null default now()
);

-- Index pour les requêtes sur les destinations
create index if not exists travel_reviews_destination_idx on travel_reviews (destination);
create index if not exists travel_reviews_user_idx       on travel_reviews ("userId");
create index if not exists travel_reviews_published_idx  on travel_reviews ("isPublished", destination);

-- RLS
alter table travel_reviews enable row level security;

-- Lecture publique des avis publiés
create policy "read_published_reviews" on travel_reviews
  for select using ("isPublished" = true);

-- L'utilisateur peut lire/modifier/supprimer ses propres avis
create policy "own_reviews" on travel_reviews
  for all using (auth.uid() = "userId");
