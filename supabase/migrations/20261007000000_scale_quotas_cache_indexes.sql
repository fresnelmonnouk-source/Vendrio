-- =====================================================================
-- NON APPLIQUÉE — à relire puis appliquer par le fondateur (SQL Editor ou `supabase db push`).
-- Objet : préparer la montée en charge.
--   1. Quota quotidien PERSISTANT par utilisateur et par fonctionnalité (ai_usage + RPC atomique),
--      en remplacement du limiteur en mémoire (par isolate, contournable en multi-instances).
--   2. Cache global des générations IA (generation_cache) : mêmes paramètres = un seul appel LLM.
--   3. Index manquants sur les colonnes filtrées par les écrans et par la RLS.
-- Idempotente : rejouable sans erreur. Postérieure à 20261006000000_roles_hardening.sql.
-- Accès : tables et RPC réservées au service_role (Edge Functions). Aucune policy => RLS bloque
-- anon et authenticated ; EXECUTE révoqué explicitement (SECURITY DEFINER appelable sinon).
-- =====================================================================

-- ── 1. Quotas IA ────────────────────────────────────────────────────
create table if not exists public.ai_usage (
  user_id  uuid    not null references auth.users(id) on delete cascade,
  day      date    not null default (now() at time zone 'utc')::date,
  feature  text    not null,
  count    integer not null default 0 check (count >= 0),
  primary key (user_id, day, feature)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- Consomme 1 unité si le plafond n'est pas atteint. Atomique : l'upsert conditionnel ne renvoie
-- une ligne que si le compteur a pu être incrémenté (pas de course entre instances).
create or replace function public.consume_ai_quota(p_user uuid, p_feature text, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_limit is null or p_limit <= 0 then
    return false;
  end if;

  insert into public.ai_usage as u (user_id, day, feature, count)
  values (p_user, (now() at time zone 'utc')::date, p_feature, 1)
  on conflict (user_id, day, feature)
  do update set count = u.count + 1
  where u.count < p_limit
  returning u.count into v_count;

  return v_count is not null;
end;
$$;
revoke execute on function public.consume_ai_quota(uuid, text, integer) from public, anon, authenticated;
grant  execute on function public.consume_ai_quota(uuid, text, integer) to service_role;

-- Purge des compteurs de plus de 35 jours (à appeler depuis une tâche planifiée, voir docs/cron).
create or replace function public.purge_ai_usage()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.ai_usage where day < (now() at time zone 'utc')::date - 35;
$$;
revoke execute on function public.purge_ai_usage() from public, anon, authenticated;
grant  execute on function public.purge_ai_usage() to service_role;

-- ── 2. Cache global des générations ────────────────────────────────
create table if not exists public.generation_cache (
  key          text        primary key,           -- sha256 des paramètres normalisés
  kind         text        not null,              -- 'programme' | 'destination' …
  payload      jsonb       not null,
  hits         integer     not null default 0,
  created_at   timestamptz not null default now(),
  last_hit_at  timestamptz not null default now()
);
alter table public.generation_cache enable row level security;
revoke all on public.generation_cache from anon, authenticated;
create index if not exists generation_cache_kind_created_idx on public.generation_cache (kind, created_at desc);

-- Lecture + comptage d'un hit en un aller-retour ; ignore les entrées plus vieilles que p_ttl_days.
create or replace function public.get_generation_cache(p_key text, p_ttl_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payload jsonb;
begin
  update public.generation_cache
     set hits = hits + 1, last_hit_at = now()
   where key = p_key
     and created_at > now() - make_interval(days => p_ttl_days)
  returning payload into v_payload;
  return v_payload;
end;
$$;
revoke execute on function public.get_generation_cache(text, integer) from public, anon, authenticated;
grant  execute on function public.get_generation_cache(text, integer) to service_role;

-- ── 3. Index ───────────────────────────────────────────────────────
-- Colonnes filtrées par les écrans (.eq userId / voyageId / programmeId) et par la RLS.
create index if not exists voyages_user_start_idx         on public.voyages ("userId", "startDate" desc);
create index if not exists voyages_user_status_idx        on public.voyages ("userId", status);
create index if not exists programmes_voyage_idx          on public.programmes ("voyageId");
create index if not exists programme_days_programme_idx   on public.programme_days ("programmeId", "dayNumber");
create index if not exists checklist_items_voyage_idx     on public.checklist_items ("voyageId");
create index if not exists notifications_user_sent_idx    on public.notifications ("userId", "sentAt" desc);
create index if not exists pretrip_messages_user_idx      on public.pretrip_messages ("userId", "voyageId", "sentAt" desc);
create index if not exists passports_user_idx             on public.passports ("userId");
create index if not exists passports_voyage_idx           on public.passports ("voyageId");
create index if not exists travel_companions_user_idx     on public.travel_companions ("userId");
create index if not exists push_tokens_user_idx           on public.push_tokens ("userId");
create index if not exists destination_views_dest_idx     on public.destination_views ("destId", "viewedAt" desc);
create index if not exists notifications_log_voyage_idx   on public.notifications_log (voyage_id, type);
