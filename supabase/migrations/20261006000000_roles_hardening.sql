-- =====================================================================
-- NON APPLIQUÉE — à relire, tester en préproduction, puis appliquer avec
-- confirmation du fondateur.
-- (Copie fidèle de la proposition de Raphaël, roles-hardening.sql, 2026-10-06.
--  Contenu SQL non modifié ; seul cet en-tête a été ajouté. Horodatage complet
--  20261006000000, postérieur à tous les fichiers de migration existants.)
-- =====================================================================

-- =====================================================================
-- PROPOSITION DE MIGRATION — NON APPLIQUÉE (relecture obligatoire)
-- Nom conseillé : supabase/migrations/20261006000000_roles_hardening.sql
-- (horodatage COMPLET et postérieur à tous les fichiers existants : voir audit M-9)
--
-- Objet : fermer l'escalade de rôle (inscription + UPDATE profiles),
--         poser le socle rôles/RLS pour les espaces Pro et Agence,
--         durcir RPC et tables à écriture client indue.
-- Idempotente : rejouable sans erreur. Chaque section = 1 transaction
--         autonome (BEGIN/COMMIT) pour pouvoir n'appliquer/annuler qu'une partie.
--
-- ORDRE D'APPLICATION (staging d'abord, puis prod avec confirmation explicite)
--   0. Sauvegarde + audit des comptes (section 0, lecture seule).
--   1. Section 1 (enum)       2. Section 4 (trigger d'inscription)
--   3. Sections 2-3 (policy + privilèges de colonnes + garde)
--   4. Section 5 (journal)    5. Section 6 (helpers)
--   6. Section 8 (écritures indues)  7. Section 9 (RPC/EXECUTE)
--   Les sections 4 puis 2/3 ferment C-1 puis C-2 : si l'on doit livrer en deux
--   temps, livrer 4 + 2 + 3 ensemble en premier (critique), le reste ensuite.
--   Compatibilité client : aucune modif de l'app n'est requise. Le client envoie
--   role:'traveler' (ignoré), n'UPDATE que `preferences` (settingsStore) et lit
--   `select *`. authService.updateProfile passe par auth.updateUser (metadata)
--   et n'est pas touché. À tester : inscription, édition de profil, avatar,
--   réglages langue/devise, lecture des réservations.
--
-- PLAN DE RETOUR ARRIÈRE : section 99 en bas (commentée). Attention : revenir
--   en arrière RÉOUVRE les failles C-1/C-2 ; préférer corriger en avant.
--   Les sections étant indépendantes, on peut retirer p.ex. la section 8 seule.
-- =====================================================================


-- =====================================================================
-- SECTION 0 — AUDIT PRÉALABLE (lecture seule, à exécuter À LA MAIN avant)
-- =====================================================================
-- a) Sauvegarde : `supabase db dump --linked -f backup_before_roles.sql`
--    (ou export CSV de public.profiles) — conserver hors du dépôt.
-- b) Comptes à rôle non-traveler (aucun Pro/Agence n'existe encore → suspects) :
--      select id, role, "createdAt", (select email from auth.users u where u.id=p.id)
--      from public.profiles p where role is distinct from 'traveler';
--    Décider UN PAR UN : rétrograder ('traveler') ou conserver (ex. admin Fresnel).
--    Voir aussi auth.users.raw_user_meta_data->>'role' pour les mêmes comptes.
-- c) Garde-fou : la migration conserve les rôles valides existants (traveler/pro/
--    agency/admin) et ramène en 'traveler' toute valeur inconnue. Elle n'efface
--    pas un admin légitime, mais NE valide pas non plus un faux admin : le tri
--    (b) est manuel et à faire AVANT ou juste APRÈS (voir fin de section 1).


-- =====================================================================
-- SECTION 1 — ENUM DES RÔLES + CONVERSION DE LA COLONNE
-- =====================================================================
begin;

do $$
begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace
                 where t.typname = 'user_role' and n.nspname = 'public') then
    create type public.user_role as enum ('traveler', 'pro', 'agency', 'admin');
  end if;
end$$;

do $$
begin
  -- Convertit uniquement si la colonne est encore de type text.
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='profiles'
               and column_name='role' and data_type <> 'USER-DEFINED') then

    alter table public.profiles alter column role drop default;

    alter table public.profiles
      alter column role type public.user_role
      using (case when role in ('traveler','pro','agency','admin')
                  then role::public.user_role
                  else 'traveler'::public.user_role end);

    alter table public.profiles alter column role set default 'traveler';
    alter table public.profiles alter column role set not null;
  end if;
end$$;

-- Rapport (visible dans les notices) : combien de comptes non-traveler subsistent
do $$
declare n int;
begin
  select count(*) into n from public.profiles where role <> 'traveler';
  raise notice 'roles-hardening: % compte(s) non-traveler à vérifier manuellement (section 0-b)', n;
end$$;

commit;


-- =====================================================================
-- SECTION 2 — POLICIES `profiles` (remplace "own_profile" for all)
-- =====================================================================
-- Dépend du helper de la section 6 (public.current_user_role) pour le WITH CHECK.
-- => on crée d'abord le helper minimal ici (create or replace, rejouable).
begin;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = (select auth.uid());
$$;
revoke all on function public.current_user_role() from public, anon;
grant execute on function public.current_user_role() to authenticated, service_role;

alter table public.profiles enable row level security;
-- NB : pas de FORCE RLS ici volontairement : le trigger d'inscription (SECURITY DEFINER, propriétaire
-- postgres) doit pouvoir insérer sans policy INSERT. Ne l'ajouter qu'après test en staging.

drop policy if exists "own_profile"          on public.profiles;
drop policy if exists "profiles_select_own"  on public.profiles;
drop policy if exists "profiles_update_own"  on public.profiles;

-- Lecture : sa propre ligne. (Un profil public d'agent/agence sera exposé par une
-- VUE ou une table dédiée avec colonnes whitelistées — jamais en ouvrant profiles.)
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ( id = (select auth.uid()) );

-- Mise à jour : seulement sa ligne, ET le rôle ne doit pas changer.
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using      ( id = (select auth.uid()) )
  with check ( id = (select auth.uid())
               and role = public.current_user_role() );

-- Volontairement AUCUNE policy INSERT / DELETE : la ligne est créée par le trigger
-- d'inscription (section 4) ; la suppression de compte passe par auth.users
-- (cascade) côté serveur. En RGPD « supprimer » = anonymiser/révoquer via service_role.

commit;


-- =====================================================================
-- SECTION 3 — PRIVILÈGES DE COLONNES + TRIGGER DE GARDE (défense en profondeur)
-- =====================================================================
begin;

-- Les RLS ne filtrent pas les colonnes : on retire l'UPDATE global et on ne
-- redonne que les colonnes éditables par l'utilisateur. `role`, `id`, `createdAt`
-- et toute future colonne (kycStatus, plan, boost…) sont donc NON modifiables
-- par défaut ; il faut un GRANT explicite pour en rendre une éditable.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant  update ("firstName","lastName","avatarUrl","copilotName",
               phone,"dateOfBirth",nationality,gender,
               preferences,"travelPreferences",
               "consentPassport","consentDate","updatedAt")
  on public.profiles to authenticated;
grant select on public.profiles to authenticated;
-- service_role et postgres gardent leurs droits complets.

-- Garde : même si un futur GRANT/policy trop large était ajouté, un appel venant
-- de l'API (JWT anon/authenticated) ne peut pas changer `role`.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    -- auth.role() = claim "role" du JWT ; NULL en connexion directe (SQL editor, migrations)
    if coalesce(auth.role(), '') in ('anon', 'authenticated') then
      raise exception 'role is read-only for API clients' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

commit;


-- =====================================================================
-- SECTION 4 — TRIGGER D'INSCRIPTION : IGNORE le rôle des metadata
-- =====================================================================
-- Remplace TOUTES les versions précédentes (consolidé, fix_auth_trigger,
-- passport_security). Le rôle est TOUJOURS 'traveler' ; l'élévation se fait
-- côté serveur (section 7, public.admin_set_role) après vérification (KYC…).
begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta   jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_dob    date;
  v_gender text;
begin
  -- Date de naissance : format strict, sinon NULL (jamais d'erreur d'inscription)
  if (v_meta->>'dateOfBirth') ~ '^\d{4}-\d{2}-\d{2}$' then
    begin
      v_dob := (v_meta->>'dateOfBirth')::date;
    exception when others then
      v_dob := null;
    end;
  end if;

  -- Genre : valeur autorisée sinon NULL (évite la violation du CHECK silencieusement avalée)
  v_gender := case when (v_meta->>'gender') in ('M','F','X') then v_meta->>'gender' else null end;

  insert into public.profiles (
    id, "firstName", "lastName", "copilotName", role,
    phone, "dateOfBirth", nationality, gender
  )
  values (
    new.id,
    left(coalesce(v_meta->>'firstName', ''), 100),
    left(coalesce(v_meta->>'lastName',  ''), 100),
    left(coalesce(nullif(v_meta->>'copilotName',''), 'KIKO'), 50),
    'traveler'::public.user_role,                 -- ⛔ JAMAIS lu des metadata
    left(v_meta->>'phone', 30),
    v_dob,
    left(v_meta->>'nationality', 3),
    v_gender
  )
  on conflict (id) do update set
    "firstName"   = excluded."firstName",
    "lastName"    = excluded."lastName",
    phone         = excluded.phone,
    "dateOfBirth" = excluded."dateOfBirth",
    nationality   = excluded.nationality,
    gender        = excluded.gender;
    -- NB : `role` volontairement absent du DO UPDATE.

  return new;
exception when others then
  -- L'inscription ne doit jamais être bloquée, mais on ne l'avale plus en silence.
  raise warning 'handle_new_user failed for %: % (%)', new.id, sqlerrm, sqlstate;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

commit;
-- Remarque : un utilisateur dont le trigger aurait échoué n'a pas de profil.
-- Le client doit gérer `profile == null` (gate : attendre profileResolved).


-- =====================================================================
-- SECTION 5 — JOURNAL D'AUDIT DES CHANGEMENTS DE RÔLE
-- =====================================================================
begin;

create table if not exists public.role_audit (
  id          bigint generated always as identity primary key,
  user_id     uuid        not null references auth.users(id) on delete cascade,
  old_role    public.user_role,
  new_role    public.user_role not null,
  changed_by  uuid,                      -- auth.uid() si connu, NULL si service/SQL
  actor_role  text,                      -- claim role du JWT (service_role, NULL…)
  reason      text,
  changed_at  timestamptz not null default now()
);

alter table public.role_audit enable row level security;
-- Aucune policy : inaccessible aux clients API. Lecture/écriture = service_role/postgres.
revoke all on public.role_audit from anon, authenticated;
create index if not exists role_audit_user_idx on public.role_audit (user_id, changed_at desc);

create or replace function public.log_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.role is distinct from old.role then
    insert into public.role_audit (user_id, old_role, new_role, changed_by, actor_role)
    values (new.id,
            case when tg_op = 'UPDATE' then old.role end,
            new.role,
            auth.uid(),
            auth.role());
  end if;
  return new;
end;
$$;
revoke all on function public.log_role_change() from public, anon, authenticated;

drop trigger if exists profiles_log_role on public.profiles;
create trigger profiles_log_role
  after insert or update of role on public.profiles
  for each row execute function public.log_role_change();

commit;


-- =====================================================================
-- SECTION 6 — HELPERS RLS (SECURITY DEFINER, search_path vide, STABLE)
-- =====================================================================
-- Usage dans les policies : `using ( (select public.is_pro()) )` — le `select`
-- englobant permet à Postgres de mettre le résultat en cache pour la requête.
-- Les helpers lisent profiles.role en base (pas le JWT) : un changement de rôle
-- (ex. suspension) est effectif immédiatement, sans attendre l'expiration du token.
begin;

create or replace function public.has_role(p_role public.user_role)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                 where p.id = (select auth.uid()) and p.role = p_role);
$$;

create or replace function public.is_pro()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_user_role() = 'pro', false);
$$;

create or replace function public.is_agency()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_user_role() = 'agency', false);
$$;

-- Agent indépendant OU agence : pour les fonctions communes (dossiers, messagerie)
create or replace function public.is_pro_or_agency()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_user_role() in ('pro','agency'), false);
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

-- Aucun accès anonyme ; les helpers ne renvoient qu'un booléen sur l'appelant.
do $$
declare f text;
begin
  foreach f in array array['has_role(public.user_role)','is_pro()','is_agency()',
                           'is_pro_or_agency()','is_admin()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
end$$;

commit;


-- =====================================================================
-- SECTION 7 — ATTRIBUTION DU RÔLE : UNIQUEMENT CÔTÉ SERVEUR
-- =====================================================================
-- Appelable par service_role uniquement (Edge Function d'admin / validation KYC,
-- webhook de paiement d'abonnement, SQL manuel). Jamais par un client.
begin;

create or replace function public.admin_set_role(
  p_user_id uuid,
  p_role    public.user_role,
  p_reason  text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.role(), 'service_role') <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.profiles set role = p_role, "updatedAt" = now() where id = p_user_id;

  update public.role_audit set reason = p_reason
   where id = (select max(id) from public.role_audit where user_id = p_user_id);
end;
$$;
revoke all on function public.admin_set_role(uuid, public.user_role, text) from public, anon, authenticated;
grant  execute on function public.admin_set_role(uuid, public.user_role, text) to service_role;

commit;
-- Exemple (Edge Function avec client service_role, après validation KYC) :
--   await admin.rpc('admin_set_role', { p_user_id, p_role: 'pro', p_reason: 'kyc approved #123' })
-- Règle produit : 'pro'/'agency' n'est accordé qu'après KYC validé (voir kyc-design-notes.md) ;
-- 'admin' uniquement posé à la main en SQL.


-- =====================================================================
-- SECTION 8 — ÉCRITURES CLIENT INDUES (audit E-4, E-5) — séparable
-- =====================================================================
-- Vérifié dans le code : le client ne fait que LIRE bookings
-- (app/(app)/voyage/[id].tsx:65) ; passport_scan_logs n'est lu/écrit que par
-- l'Edge Function (service_role). On passe à SELECT seul pour l'utilisateur.
begin;

drop policy if exists "own_bookings"  on public.bookings;
drop policy if exists "bookings_select_own" on public.bookings;
create policy "bookings_select_own" on public.bookings
  for select to authenticated using ( "userId" = (select auth.uid()) );
revoke insert, update, delete on public.bookings from anon, authenticated;

drop policy if exists "own_scan_logs" on public.passport_scan_logs;
drop policy if exists "scan_logs_select_own" on public.passport_scan_logs;
create policy "scan_logs_select_own" on public.passport_scan_logs
  for select to authenticated using ( "userId" = (select auth.uid()) );
revoke insert, update, delete on public.passport_scan_logs from anon, authenticated;

-- notifications : lecture + marquer comme lue ; création côté serveur uniquement
drop policy if exists "own_notifs" on public.notifications;
drop policy if exists "notifs_select_own" on public.notifications;
drop policy if exists "notifs_update_own" on public.notifications;
create policy "notifs_select_own" on public.notifications
  for select to authenticated using ( "userId" = (select auth.uid()) );
create policy "notifs_update_own" on public.notifications
  for update to authenticated
  using ( "userId" = (select auth.uid()) ) with check ( "userId" = (select auth.uid()) );
revoke insert, update, delete on public.notifications from anon, authenticated;
grant  update ("isRead","readAt") on public.notifications to authenticated;
-- ⚠ Si le client supprime ou crée des notifications aujourd'hui, retirer cette
--   partie ou ajouter les policies correspondantes AVANT d'appliquer (à vérifier :
--   grep `from('notifications')` — non présent dans les appels relevés à l'audit).

commit;


-- =====================================================================
-- SECTION 9 — RPC / EXECUTE (audit M-1) — séparable
-- =====================================================================
begin;

-- 9.1 Fonctions exposées : plus d'accès anon ; search_path fixé.
alter function public.increment_destination_programs(uuid) set search_path = public, pg_temp;
alter function public.increment_destination_views(uuid)    set search_path = public, pg_temp;
revoke execute on function public.increment_destination_programs(uuid) from public, anon;
revoke execute on function public.increment_destination_views(uuid)    from public, anon;
grant  execute on function public.increment_destination_programs(uuid) to authenticated, service_role;
grant  execute on function public.increment_destination_views(uuid)    to authenticated, service_role;
-- (Recommandé ensuite : dériver `views` de destination_views côté serveur et
--  supprimer ces RPC ; un utilisateur connecté peut encore gonfler le compteur.)

-- 9.2 Fonction de quota : serveur seulement
alter function public.get_scan_count_today(uuid) set search_path = public, pg_temp;
revoke execute on function public.get_scan_count_today(uuid) from public, anon, authenticated;
grant  execute on function public.get_scan_count_today(uuid) to service_role;

-- 9.3 Futur : toute NOUVELLE fonction créée par ce rôle n'est plus exécutable par
--     anon/PUBLIC par défaut. Conséquence : un GRANT explicite est requis pour
--     chaque RPC voulue côté client (comportement voulu = « deny by default »).
alter default privileges in schema public revoke execute on functions from public, anon;

-- 9.4 Vue de tendance : respecter la RLS de l'appelant (Postgres ≥ 15)
-- (DÉCISION REQUISE — laissé commenté) :
-- alter view public.trending_destinations set (security_invoker = true);
-- ⚠ Avec security_invoker, destination_views n'est lisible que pour ses propres
--   lignes : le score « vues 30j » deviendrait celui de l'appelant. Si le score
--   global est voulu, NE PAS appliquer 9.4 ; créer plutôt une vue/MV agrégée
--   détenue par un rôle dédié. (À trancher avant exécution.)

commit;


-- =====================================================================
-- SECTION 10 — SQUELETTE RLS POUR LES FUTURES TABLES PRO / AGENCE (GABARIT)
-- =====================================================================
-- Ne s'exécute PAS tel quel : à copier par table, en remplaçant <…>.
-- Règles :
--   1. RLS activée + forcée sur CHAQUE nouvelle table (revue : aucune table sans RLS).
--   2. Une policy par commande (select/insert/update/delete) ; jamais `for all`
--      sur une table qui contient du privilège, de l'argent ou du statut de vérif.
--   3. Toujours `(select auth.uid())` / `(select public.is_pro())` (cache) et
--      WITH CHECK explicite sur insert/update.
--   4. Les colonnes d'état sensibles (status serveur, montant, commission, boost,
--      kycStatus, plan) ne sont PAS dans le GRANT UPDATE du client : elles ne se
--      changent que via service_role / RPC SECURITY DEFINER contrôlée.
--   5. Toute RPC SECURITY DEFINER : `set search_path = ''`, `revoke … from public, anon`,
--      grant explicite, contrôle d'autorisation DANS le corps (auth.uid() / rôle).
--   6. Aucune autorisation fondée sur user_metadata ; helpers uniquement.
--
-- ── 10.1 Appartenance à une agence (lecture par helper, pas de sous-requête inline)
-- create table if not exists public.agencies (
--   id uuid primary key default gen_random_uuid(),
--   name text not null,
--   owner_id uuid not null references auth.users(id),
--   "createdAt" timestamptz not null default now()
-- );
-- create table if not exists public.agency_members (
--   agency_id uuid not null references public.agencies(id) on delete cascade,
--   user_id   uuid not null references auth.users(id)      on delete cascade,
--   member_role text not null default 'agent' check (member_role in ('agent','manager','owner')),
--   primary key (agency_id, user_id)
-- );
-- alter table public.agencies       enable row level security; alter table public.agencies       force row level security;
-- alter table public.agency_members enable row level security; alter table public.agency_members force row level security;
--
-- create or replace function public.is_agency_member(p_agency uuid)
-- returns boolean language sql stable security definer set search_path = '' as $$
--   select exists (select 1 from public.agency_members m
--                  where m.agency_id = p_agency and m.user_id = (select auth.uid()));
-- $$;
-- create or replace function public.is_agency_manager(p_agency uuid)
-- returns boolean language sql stable security definer set search_path = '' as $$
--   select exists (select 1 from public.agency_members m
--                  where m.agency_id = p_agency and m.user_id = (select auth.uid())
--                    and m.member_role in ('manager','owner'));
-- $$;
-- (revoke all … from public, anon ; grant execute … to authenticated pour chacune)
--
-- create policy agencies_select  on public.agencies for select to authenticated
--   using ( (select public.is_agency_member(id)) or (select public.is_admin()) );
-- -- Pas d'insert/update/delete client : création d'agence = RPC serveur après KYC société.
--
-- ── 10.2 Table « dossier » (pipeline) appartenant à un pro ou à une agence
-- create table if not exists public.pro_cases (
--   id uuid primary key default gen_random_uuid(),
--   owner_id  uuid not null references auth.users(id),            -- pro propriétaire
--   agency_id uuid references public.agencies(id),                -- null = pro indépendant
--   traveler_id uuid references auth.users(id),                   -- client voyageur concerné
--   title text not null,
--   stage text not null default 'new' check (stage in ('new','quoted','booked','closed')),
--   amount numeric(12,2),                                         -- écrit serveur uniquement
--   "createdAt" timestamptz not null default now()
-- );
-- alter table public.pro_cases enable row level security; alter table public.pro_cases force row level security;
--
-- -- Lecture : le pro propriétaire, ses collègues d'agence, le voyageur concerné
-- create policy pro_cases_select on public.pro_cases for select to authenticated using (
--      owner_id = (select auth.uid())
--   or traveler_id = (select auth.uid())
--   or (agency_id is not null and (select public.is_agency_member(agency_id)))
--   or (select public.is_admin())
-- );
-- -- Création : un pro/agence authentifié, pour lui-même
-- create policy pro_cases_insert on public.pro_cases for insert to authenticated
--   with check ( owner_id = (select auth.uid()) and (select public.is_pro_or_agency())
--                and (agency_id is null or (select public.is_agency_member(agency_id))) );
-- -- Mise à jour : le propriétaire ou un manager ; seules `title`/`stage` modifiables (GRANT colonnes)
-- create policy pro_cases_update on public.pro_cases for update to authenticated
--   using ( owner_id = (select auth.uid())
--           or (agency_id is not null and (select public.is_agency_manager(agency_id))) )
--   with check ( owner_id = (select auth.uid())
--           or (agency_id is not null and (select public.is_agency_manager(agency_id))) );
-- revoke insert, update, delete on public.pro_cases from anon, authenticated;
-- grant insert (owner_id, agency_id, traveler_id, title) on public.pro_cases to authenticated;
-- grant update (title, stage)                            on public.pro_cases to authenticated;
-- -- (delete : pas de policy → suppression logique par statut 'closed')
--
-- ── 10.3 Messagerie : accès via participation à la conversation
-- create table public.conversations ( id uuid primary key default gen_random_uuid(), case_id uuid references public.pro_cases(id) );
-- create table public.conversation_members ( conversation_id uuid references public.conversations(id) on delete cascade,
--   user_id uuid references auth.users(id) on delete cascade, primary key (conversation_id, user_id) );
-- create table public.messages ( id uuid primary key default gen_random_uuid(),
--   conversation_id uuid not null references public.conversations(id) on delete cascade,
--   sender_id uuid not null references auth.users(id), body text not null check (char_length(body) <= 4000),
--   "createdAt" timestamptz not null default now() );
-- create function public.is_conversation_member(p uuid) returns boolean language sql stable security definer set search_path='' as
--   $$ select exists (select 1 from public.conversation_members m where m.conversation_id=p and m.user_id=(select auth.uid())) $$;
-- create policy messages_select on public.messages for select to authenticated using ( (select public.is_conversation_member(conversation_id)) );
-- create policy messages_insert on public.messages for insert to authenticated
--   with check ( sender_id = (select auth.uid()) and (select public.is_conversation_member(conversation_id)) );
-- -- pas d'update/delete client ; modération = service_role.
--
-- ── 10.4 Offres / boost / abonnements : lecture seule côté client
-- Le statut d'abonnement, le plan, le boost, les montants sont écrits UNIQUEMENT par
-- un webhook de paiement vérifié (signature HMAC, corps brut, comparaison à temps
-- constant, idempotence par event id) exécuté avec service_role. Les tables
-- `subscriptions`, `boosts`, `payments` : policy SELECT own (owner_id = auth.uid()),
-- AUCUNE policy d'écriture, REVOKE insert/update/delete.
--
-- ── 10.5 Vérification KYC (voir kyc-design-notes.md) : table `kyc_verifications`
-- séparée de profiles, status écrit par le serveur seulement ; helper
-- is_verified_pro() = is_pro_or_agency() ET kyc approuvé non expiré — les actions
-- publiques (publier une offre, être visible, encaisser) exigent is_verified_pro().


-- =====================================================================
-- SECTION 11 — TESTS DE NON-RÉGRESSION (à jouer en STAGING, rôle authenticated simulé)
-- =====================================================================
-- Doivent ÉCHOUER (42501 / 0 ligne) :
--   set local role authenticated;
--   set local request.jwt.claims = '{"sub":"<uuid-user>","role":"authenticated"}';
--   update public.profiles set role = 'admin'  where id = '<uuid-user>';      -- refusé (privilège colonne)
--   insert into public.profiles (id, role) values (gen_random_uuid(), 'pro');  -- refusé
--   delete from public.profiles where id = '<uuid-user>';                      -- refusé
--   update public.bookings set status = 'x';  insert into public.bookings ...; -- refusé
--   delete from public.passport_scan_logs;                                     -- refusé
--   select public.admin_set_role('<uuid-user>','admin');                       -- refusé
--   set local role anon; select public.increment_destination_views(gen_random_uuid()); -- refusé
-- Doivent RÉUSSIR :
--   update public.profiles set "firstName"='X' where id = '<uuid-user>';
--   update public.profiles set preferences = preferences || '{"language":"en"}' where id='<uuid-user>';
--   select * from public.profiles;  -- 1 ligne (la sienne)
-- Inscription : signUp avec options.data.role='admin' → profiles.role = 'traveler'.


-- =====================================================================
-- SECTION 99 — RETOUR ARRIÈRE (COMMENTÉ — à n'utiliser qu'en urgence)
-- =====================================================================
-- ⚠ Réintroduit C-1/C-2. Faire un `pg_dump` avant. Ordre inverse de l'application.
-- begin;
--   -- 9 : restaurer EXECUTE (si une fonction cliente s'est cassée)
--   grant execute on function public.increment_destination_programs(uuid), public.increment_destination_views(uuid) to anon, authenticated;
--   alter default privileges in schema public grant execute on functions to public, anon;
--   -- 8 : réouvrir les écritures client
--   drop policy if exists "bookings_select_own" on public.bookings;
--   create policy "own_bookings" on public.bookings for all using (auth.uid() = "userId");
--   grant insert, update, delete on public.bookings to authenticated;
--   drop policy if exists "scan_logs_select_own" on public.passport_scan_logs;
--   create policy "own_scan_logs" on public.passport_scan_logs for all using (auth.uid() = "userId");
--   grant insert, update, delete on public.passport_scan_logs to authenticated;
--   drop policy if exists "notifs_select_own" on public.notifications;
--   drop policy if exists "notifs_update_own" on public.notifications;
--   create policy "own_notifs" on public.notifications for all using (auth.uid() = "userId");
--   grant insert, update, delete on public.notifications to authenticated;
--   -- 7/6/5 : fonctions & journal (sans danger à conserver ; supprimer seulement si bloquant)
--   drop function if exists public.admin_set_role(uuid, public.user_role, text);
--   drop trigger  if exists profiles_log_role on public.profiles;
--   drop function if exists public.log_role_change();
--   -- 3/2 : retour au comportement initial de profiles
--   drop trigger  if exists profiles_guard_role on public.profiles;
--   drop function if exists public.guard_profile_role();
--   drop policy if exists "profiles_select_own" on public.profiles;
--   drop policy if exists "profiles_update_own" on public.profiles;
--   alter table public.profiles no force row level security;
--   grant insert, update, delete on public.profiles to authenticated;
--   create policy "own_profile" on public.profiles for all using (auth.uid() = id);
--   -- 1 : enum → text (non destructif)
--   alter table public.profiles alter column role drop default;
--   alter table public.profiles alter column role type text using role::text;
--   alter table public.profiles alter column role set default 'traveler';
--   -- 4 : le trigger d'inscription : NE PAS restaurer la lecture du rôle des metadata.
-- commit;
