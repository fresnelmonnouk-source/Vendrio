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
  preferences   jsonb not null default '{"language":"fr","currency":"EUR","pushPretrip":true,"pushPosttrip":true}',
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
create policy "own_profile"    on profiles         for all using (auth.uid() = id);
create policy "own_voyages"    on voyages           for all using (auth.uid() = "userId");
create policy "own_checklist"  on checklist_items   for all using (auth.uid() = (select "userId" from voyages where id = "voyageId"));
create policy "own_programmes" on programmes        for all using (auth.uid() = (select "userId" from voyages where id = "voyageId"));
create policy "own_days"       on programme_days    for all using (auth.uid() = (select v."userId" from voyages v join programmes p on p."voyageId" = v.id where p.id = "programmeId"));
create policy "own_passports"  on passports         for all using (auth.uid() = "userId");
create policy "own_notifs"     on notifications     for all using (auth.uid() = "userId");
create policy "own_pretrip"    on pretrip_messages  for all using (auth.uid() = "userId");
create policy "own_tokens"     on push_tokens       for all using (auth.uid() = "userId");

-- ─── TRIGGER : profil auto à l'inscription ───────────────────
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id, "firstName", "lastName", "copilotName", role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'firstName', ''),
    coalesce(new.raw_user_meta_data->>'lastName', ''),
    'KIKO',
    coalesce(new.raw_user_meta_data->>'role', 'traveler')
  );
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
