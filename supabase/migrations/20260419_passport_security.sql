-- ─────────────────────────────────────────────────────────────
-- MIGRATION : Sécurité Passeport + Proches + Profil enrichi
-- TravelFlow AI V1.0 — À exécuter dans Supabase SQL Editor
-- ─────────────────────────────────────────────────────────────

-- ─── 1. ENRICHISSEMENT TABLE PROFILES ────────────────────────
alter table profiles
  add column if not exists phone             text,
  add column if not exists "dateOfBirth"     date,
  add column if not exists nationality       text,
  add column if not exists "consentPassport" boolean not null default false,
  add column if not exists "consentDate"     timestamptz;

-- ─── 2. TABLE TRAVEL_COMPANIONS ──────────────────────────────
-- Stocker les proches de l'utilisateur (conjoint, enfants)
create table if not exists travel_companions (
  id               uuid primary key default uuid_generate_v4(),
  "userId"         uuid not null references auth.users(id) on delete cascade,
  relationship     text not null check (relationship in ('spouse','child','other')),
  "firstName"      text not null,
  "lastName"       text not null,
  "dateOfBirth"    date,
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

-- ─── 7. MISE À JOUR DU TRIGGER PROFIL ────────────────────────
-- Stocker les nouveaux champs lors de l'inscription
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (
    id, "firstName", "lastName", "copilotName", role,
    phone, "dateOfBirth", nationality
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'firstName', ''),
    coalesce(new.raw_user_meta_data->>'lastName', ''),
    coalesce(new.raw_user_meta_data->>'copilotName', 'KIKO'),
    coalesce(new.raw_user_meta_data->>'role', 'traveler'),
    new.raw_user_meta_data->>'phone',
    nullif(trim(new.raw_user_meta_data->>'dateOfBirth'), '')::date,
    new.raw_user_meta_data->>'nationality'
  )
  on conflict (id) do update set
    "firstName"   = excluded."firstName",
    "lastName"    = excluded."lastName",
    phone         = excluded.phone,
    "dateOfBirth" = excluded."dateOfBirth",
    nationality   = excluded.nationality;
  return new;
end;
$$;

-- ─── 8. FONCTION RATE LIMITING ────────────────────────────────
-- Retourne le nombre de scans des dernières 24h pour un user
create or replace function get_scan_count_today(p_user_id uuid)
returns int language sql security definer as $$
  select count(*)::int
  from passport_scan_logs
  where "userId" = p_user_id
    and "scannedAt" >= now() - interval '24 hours';
$$;

-- ─────────────────────────────────────────────────────────────
-- FIN DE MIGRATION
-- ─────────────────────────────────────────────────────────────
