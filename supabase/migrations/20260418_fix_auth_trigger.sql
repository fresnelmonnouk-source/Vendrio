-- ─── FIX : AUTH REGISTRATION ERROR ───────────────────
-- Ce script ajoute la colonne 'role' manquante et répare le trigger d'inscription.
-- À exécuter dans le SQL Editor de Supabase si vous avez déjà lancé init_schema.sql.

-- 1. Ajout de la colonne role si elle n'existe pas
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'traveler';

-- 2. Mise à jour de la fonction trigger pour être plus résiliente
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, "firstName", "lastName", role, "copilotName")
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'firstName', ''),
    COALESCE(new.raw_user_meta_data->>'lastName', ''),
    COALESCE(new.raw_user_meta_data->>'role', 'traveler'),
    'KIKO'
  );
  RETURN new;
END;
$$;
