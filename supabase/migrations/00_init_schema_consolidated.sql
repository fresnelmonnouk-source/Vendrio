-- ─────────────────────────────────────────────────────────────
-- SCHEMA CONSOLIDÉ — TravelFlow AI
-- Ce script regroupe proprement (idempotent, sans perte de données) : 
-- 1. 20260418_init_schema.sql
-- 2. 20260418_fix_auth_trigger.sql (remplacé par la V2)
-- 3. 20260419_passport_security.sql
-- ─────────────────────────────────────────────────────────────

-- ─────────────────────────────────────────────────────────────
-- SCHEMA INITIAL — TravelFlow AI
-- À exécuter dans Supabase Dashboard > SQL Editor
-- ─────────────────────────────────────────────────────────────

-- Extensions
create extension if not exists "uuid-ossp";

-- ─── PROFILES ────────────────────────────────────────────────
create table if not exists profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  "firstName"   text not null default '',
  "lastName"    text not null default '',
  "avatarUrl"   text,
  "copilotName" text not null default 'KIKO',
  role          text not null default 'traveler',
  phone         text,
  "dateOfBirth" date,
  nationality   text,
  "consentPassport" boolean not null default false,
  "consentDate"     timestamptz,
  gender            text check (gender in ('M','F','X')),
  preferences       jsonb not null default '{"language":"fr","currency":"EUR","pushPretrip":true,"pushPosttrip":true}',
  "travelPreferences" jsonb not null default '{"preferredClass":"economy","dietaryRequirements":"","travelStyles":[],"specialRequests":""}',
  "createdAt"   timestamptz not null default now(),
  "updatedAt"   timestamptz not null default now()
);

-- ─── VOYAGES ─────────────────────────────────────────────────
create table if not exists voyages (
  id              uuid primary key default uuid_generate_v4(),
  "userId"        uuid not null references auth.users(id) on delete cascade,
  title           text not null,
  destination     text not null,
  "startDate"     date not null,
  "endDate"       date not null,
  status          text not null default 'draft' check (status in ('draft','preparing','active','completed','cancelled')),
  "travelerCount" int not null default 1,
  budget          text not null default 'standard' check (budget in ('budget','standard','premium','luxury')),
  "voyageType"    text not null default 'solo' check ("voyageType" in ('solo','couple','family','friends')),
  "imageUrl"      text,
  nps             int,
  countries       text[],
  "createdAt"     timestamptz not null default now(),
  "updatedAt"     timestamptz not null default now()
);

-- ─── CHECKLIST ITEMS ─────────────────────────────────────────
create table if not exists checklist_items (
  id          uuid primary key default uuid_generate_v4(),
  "voyageId"  uuid not null references voyages(id) on delete cascade,
  title       text not null,
  "isCompleted" boolean not null default false,
  category    text not null check (category in ('documents','packing','todo')),
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

-- ─── PROGRAMMES ──────────────────────────────────────────────
create table if not exists programmes (
  id                  uuid primary key default uuid_generate_v4(),
  "voyageId"          uuid not null references voyages(id) on delete cascade,
  "isGenerated"       boolean not null default true,
  "totalBudgetApprox" numeric,
  "generalTips"       text[],
  "createdAt"         timestamptz not null default now(),
  "updatedAt"         timestamptz not null default now()
);

-- ─── PROGRAMME DAYS ──────────────────────────────────────────
create table if not exists programme_days (
  id                  uuid primary key default uuid_generate_v4(),
  "programmeId"       uuid not null references programmes(id) on delete cascade,
  "dayNumber"         int not null,
  city                text not null,
  title               text not null,
  date                date not null,
  activities          jsonb not null default '[]',
  accommodation       jsonb,
  restaurants         jsonb not null default '[]',
  "dailyBudgetApprox" numeric not null default 0,
  "iaNotes"           text not null default '',
  "photoSuggestionUrl" text,
  "createdAt"         timestamptz not null default now(),
  "updatedAt"         timestamptz not null default now()
);

-- ─── PASSEPORTS ──────────────────────────────────────────────
create table if not exists passports (
  id                    uuid primary key default uuid_generate_v4(),
  "voyageId"            uuid not null references voyages(id) on delete cascade,
  "userId"              uuid not null references auth.users(id) on delete cascade,
  "lastName"            text not null,
  "firstName"           text not null,
  "passportNumber"      text not null,
  nationality           text not null,
  "birthDate"           date not null,
  "expiryDate"          date not null,
  gender                text not null check (gender in ('M','F','X')),
  "isValid"             boolean not null default true,
  "isExpirySufficient"  boolean not null default true,
  "visaRequired"        boolean not null default false,
  "visaType"            text,
  alerts                jsonb not null default '[]',
  "scannedAt"           timestamptz not null default now(),
  "imageUrl"            text
);

-- ─── NOTIFICATIONS ───────────────────────────────────────────
create table if not exists notifications (
  id        uuid primary key default uuid_generate_v4(),
  "userId"  uuid not null references auth.users(id) on delete cascade,
  type      text not null check (type in ('pretrip','passport_alert','bot_response','posttrip','suggestion','system')),
  title     text not null,
  body      text not null,
  data      jsonb,
  "isRead"  boolean not null default false,
  "sentAt"  timestamptz not null default now(),
  "readAt"  timestamptz
);

-- ─── PRETRIP MESSAGES ────────────────────────────────────────
create table if not exists pretrip_messages (
  id                    uuid primary key default uuid_generate_v4(),
  "voyageId"            uuid not null references voyages(id) on delete cascade,
  "userId"              uuid not null references auth.users(id) on delete cascade,
  "daysBeforeDeparture" int not null,
  title                 text not null,
  content               text not null,
  category              text not null,
  "isRead"              boolean not null default false,
  "sentAt"              timestamptz not null default now()
);

-- ─── PUSH TOKENS ─────────────────────────────────────────────
create table if not exists push_tokens (
  id              uuid primary key default uuid_generate_v4(),
  "userId"        uuid not null references auth.users(id) on delete cascade,
  token           text not null unique,
  platform        text not null check (platform in ('ios','android')),
  "registeredAt"  timestamptz not null default now()
);

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────
alter table profiles         enable row level security;
alter table voyages          enable row level security;
alter table checklist_items  enable row level security;
alter table programmes       enable row level security;
alter table programme_days   enable row level security;
alter table passports        enable row level security;
alter table notifications    enable row level security;
alter table pretrip_messages enable row level security;
alter table push_tokens      enable row level security;

-- Policies : chaque utilisateur ne voit que ses propres données
drop policy if exists "own_profile" on profiles;
create policy "own_profile" on profiles         for all using (auth.uid() = id);
drop policy if exists "own_voyages" on voyages;
create policy "own_voyages" on voyages           for all using (auth.uid() = "userId");
drop policy if exists "own_checklist" on checklist_items;
create policy "own_checklist" on checklist_items   for all using (auth.uid() = (select "userId" from voyages where id = "voyageId"));
drop policy if exists "own_programmes" on programmes;
create policy "own_programmes" on programmes        for all using (auth.uid() = (select "userId" from voyages where id = "voyageId"));
drop policy if exists "own_days" on programme_days;
create policy "own_days" on programme_days    for all using (auth.uid() = (select v."userId" from voyages v join programmes p on p."voyageId" = v.id where p.id = "programmeId"));
drop policy if exists "own_passports" on passports;
create policy "own_passports" on passports         for all using (auth.uid() = "userId");
drop policy if exists "own_notifs" on notifications;
create policy "own_notifs" on notifications     for all using (auth.uid() = "userId");
drop policy if exists "own_pretrip" on pretrip_messages;
create policy "own_pretrip" on pretrip_messages  for all using (auth.uid() = "userId");
drop policy if exists "own_tokens" on push_tokens;
create policy "own_tokens" on push_tokens       for all using (auth.uid() = "userId");

-- Le trigger appelle directement la fonction finale plus bas
-- ====================================================================
-- SUITE : 20260419_passport_security (Extensions et modifications)
-- ====================================================================

-- ─────────────────────────────────────────────────────────────
-- MIGRATION : Sécurité Passeport + Proches + Profil enrichi
-- TravelFlow AI V1.0 — À exécuter dans Supabase SQL Editor
-- ─────────────────────────────────────────────────────────────

-- ─── 1. TABLE TRAVEL_COMPANIONS ──────────────────────────────
-- Stocker les proches de l'utilisateur (conjoint, enfants)
create table if not exists travel_companions (
  id               uuid primary key default uuid_generate_v4(),
  "userId"         uuid not null references auth.users(id) on delete cascade,
  relationship     text not null check (relationship in ('spouse','child','other')),
  "firstName"      text not null,
  "lastName"       text not null,
  "dateOfBirth"    date,
  gender           text check (gender in ('M','F','X')),
  -- Consentement RGPD :
  -- Pour un enfant mineur : l'utilisateur déclare être représentant légal
  -- Pour le conjoint : l'utilisateur déclare avoir obtenu son consentement
  "consentDeclared"  boolean not null default false,
  "consentText"      text,    -- Texte exact de la déclaration affichée
  "consentAt"        timestamptz,
  "createdAt"        timestamptz not null default now(),
  "updatedAt"        timestamptz not null default now()
);

-- ─── 3. ENRICHISSEMENT TABLE PASSPORTS ───────────────────────
alter table passports
  -- Lien vers un proche (NULL si passeport du titulaire du compte)
  add column if not exists "companionId"      uuid references travel_companions(id) on delete set null,
  -- Qui est le détenteur du passeport ?
  add column if not exists "ownerType"        text not null default 'self'
    check ("ownerType" in ('self','spouse','child','other')),
  -- Consentement déclaré au moment du scan
  add column if not exists "consentDeclared"  boolean not null default false,
  -- Rate limiting : compteur de scans
  add column if not exists "scanCount"        int not null default 0,
  add column if not exists "lastScanAt"       timestamptz;

-- ─── 4. CONTRAINTE UNICITÉ NUMÉRO DE PASSEPORT ───────────────
-- Un numéro de passeport ne peut être enregistré qu'une seule fois
-- dans toute la base (protection usurpation d'identité)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'passports_number_unique'
  ) then
    alter table passports
      add constraint passports_number_unique unique ("passportNumber");
  end if;
end$$;

-- ─── 5. TABLE PASSPORT_SCAN_LOGS ─────────────────────────────
-- Rate limiting : log de chaque tentative de scan par utilisateur
create table if not exists passport_scan_logs (
  id          uuid primary key default uuid_generate_v4(),
  "userId"    uuid not null references auth.users(id) on delete cascade,
  "scannedAt" timestamptz not null default now(),
  success     boolean not null default false,
  "ipHash"    text   -- Hash de l'IP pour audit (optionnel)
);

-- ─── 6. RLS — NOUVELLES TABLES ───────────────────────────────
alter table travel_companions    enable row level security;
alter table passport_scan_logs   enable row level security;

-- Chaque utilisateur ne voit et ne modifie QUE ses propres proches
drop policy if exists "own_companions" on travel_companions;
create policy "own_companions"
  on travel_companions for all
  using (auth.uid() = "userId");

-- Chaque utilisateur ne voit que ses propres logs de scan
drop policy if exists "own_scan_logs" on passport_scan_logs;
create policy "own_scan_logs"
  on passport_scan_logs for all
  using (auth.uid() = "userId");

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id, "firstName", "lastName", "copilotName", role,
    phone, "dateOfBirth", nationality, gender
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'firstName', ''),
    coalesce(new.raw_user_meta_data->>'lastName', ''),
    coalesce(new.raw_user_meta_data->>'copilotName', 'KIKO'),
    coalesce(new.raw_user_meta_data->>'role', 'traveler'),
    new.raw_user_meta_data->>'phone',
    case 
      when (new.raw_user_meta_data->>'dateOfBirth') ~ '^\d{4}-\d{2}-\d{2}$' 
      then (new.raw_user_meta_data->>'dateOfBirth')::date 
      else null 
    end,
    new.raw_user_meta_data->>'nationality',
    new.raw_user_meta_data->>'gender'
  )
  on conflict (id) do update set
    "firstName"   = excluded."firstName",
    "lastName"    = excluded."lastName",
    phone         = excluded.phone,
    "dateOfBirth" = excluded."dateOfBirth",
    nationality   = excluded.nationality,
    gender        = excluded.gender;
  
  return new;
exception when others then
  -- Sécurité absolue : l'inscription auth.users ne doit JAMAIS bloquer
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── 8. FONCTION RATE LIMITING ────────────────────────────────
-- Retourne le nombre de scans des dernières 24h pour un user
create or replace function get_scan_count_today(p_user_id uuid)
returns int language sql security definer as $$
  select count(*)::int
  from passport_scan_logs
  where "userId" = p_user_id
    and "scannedAt" >= now() - interval '24 hours';
$$;

-- ─── 9. STORAGE : AVATARS ─────────────────────────────────────
-- Création du bucket pour les photos de profil
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Politique : Tout le monde peut voir les avatars (public: true)
drop policy if exists "Avatars are public" on storage.objects;
create policy "Avatars are public"
  on storage.objects for select
  using ( bucket_id = 'avatars' );

-- Politique : Un utilisateur peut uploader son propre avatar
drop policy if exists "Users can upload their own avatar" on storage.objects;
create policy "Users can upload their own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Politique : Un utilisateur peut mettre à jour son propre avatar
drop policy if exists "Users can update their own avatar" on storage.objects;
create policy "Users can update their own avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- ─── 10. TABLE TRAVEL_REVIEWS ──────────────────────────────────
-- Retours d'expérience réels des voyageurs
create table if not exists travel_reviews (
  id                    uuid primary key default uuid_generate_v4(),
  "voyageId"            uuid references voyages(id) on delete set null,
  "userId"              uuid not null references auth.users(id) on delete cascade,
  destination           text not null,
  countries             text[] not null default '{}',
  "travelMonth"         int check ("travelMonth" between 1 and 12),
  "travelYear"          int,
  "durationDays"        int,
  "travelerCount"       int,
  "voyageType"          text check ("voyageType" in ('solo','couple','family','friends')),
  "npsScore"            int not null check ("npsScore" between 1 and 10),
  "ratingProgramme"     int check ("ratingProgramme" between 1 and 5),
  "ratingHebergement"   int check ("ratingHebergement" between 1 and 5),
  "ratingTransport"     int check ("ratingTransport" between 1 and 5),
  "ratingSecurite"      int check ("ratingSecurite" between 1 and 5),
  "ratingRapportQualite" int check ("ratingRapportQualite" between 1 and 5),
  "budgetEstime"        numeric,
  "budgetReel"          numeric,
  "budgetCurrency"      text not null default 'EUR',
  "budgetParJour"       numeric generated always as (
    case when "budgetReel" is not null and "durationDays" > 0
    then round("budgetReel" / "durationDays", 2) end
  ) stored,
  "topPlaces"           text[] not null default '{}',
  "flops"               text[] not null default '{}',
  "hiddenGems"          text[] not null default '{}',
  "practicalTips"       text,
  "bestSeason"          text check ("bestSeason" in ('printemps','ete','automne','hiver','toute_annee')),
  "wouldReturn"         boolean,
  testimonial           text,
  "testimonialAi"       text,
  "isAiReformulated"    boolean not null default false,
  "isPublished"         boolean not null default true,
  "publishedAt"         timestamptz default now(),
  "createdAt"           timestamptz not null default now(),
  "updatedAt"           timestamptz not null default now()
);

-- Index performance
create index if not exists travel_reviews_destination_idx on travel_reviews (destination);
create index if not exists travel_reviews_user_idx       on travel_reviews ("userId");
create index if not exists travel_reviews_published_idx  on travel_reviews ("isPublished", destination);

-- RLS Travel Reviews
alter table travel_reviews enable row level security;
drop policy if exists "read_published_reviews" on travel_reviews;
create policy "read_published_reviews" on travel_reviews for select using ("isPublished" = true);
drop policy if exists "own_reviews" on travel_reviews;
create policy "own_reviews" on travel_reviews for all using (auth.uid() = "userId");

-- ─────────────────────────────────────────────────────────────
-- FIN DE MIGRATION
-- ─────────────────────────────────────────────────────────────

