-- =====================================================================
-- MODÈLE — tâches planifiées (pg_cron + pg_net). NON appliqué, NON une migration.
-- À exécuter manuellement dans le SQL Editor APRÈS avoir :
--   1. posé le secret CRON_SECRET (Edge Functions > Secrets) ;
--   2. déployé la fonction pretrip-scheduler ;
--   3. activé les extensions pg_cron et pg_net (Database > Extensions).
-- Remplacer <PROJECT_REF> et stocker CRON_SECRET dans le Vault (jamais en clair dans le SQL).
-- =====================================================================

-- Secret dans le Vault (une fois ; remplacer la valeur par celle de CRON_SECRET) :
-- select vault.create_secret('<VALEUR_CRON_SECRET>', 'cron_secret');

-- Rappels avant départ : tous les jours à 08:00 UTC.
select cron.schedule(
  'pretrip-scheduler-daily',
  '0 8 * * *',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/pretrip-scheduler',
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body    := '{}'::jsonb
  );
  $$
);

-- Purge des compteurs de quota (> 35 jours) : tous les jours à 03:00 UTC.
select cron.schedule(
  'purge-ai-usage-daily',
  '0 3 * * *',
  $$ select public.purge_ai_usage(); $$
);

-- Vérifier / retirer :
--   select jobid, jobname, schedule from cron.job;
--   select cron.unschedule('pretrip-scheduler-daily');
