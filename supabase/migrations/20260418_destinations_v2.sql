-- ─────────────────────────────────────────────────────────────
-- DESTINATIONS V2 — Ajout colonnes + tracking + trending
-- ─────────────────────────────────────────────────────────────

ALTER TABLE explorer_destinations
  ADD COLUMN IF NOT EXISTS country      text,
  ADD COLUMN IF NOT EXISTS continent    text CHECK (continent IN ('Europe','Asie','Amériques','Afrique','Océanie','Moyen-Orient')),
  ADD COLUMN IF NOT EXISTS views        int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS programs_count int NOT NULL DEFAULT 0;

-- ─── TRACKING DES VUES ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS destination_views (
  id        uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "destId"  uuid REFERENCES explorer_destinations(id) ON DELETE CASCADE,
  "userId"  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  "viewedAt" timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE destination_views ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "insert_own_view" ON destination_views;
DROP POLICY IF EXISTS "read_own_views"  ON destination_views;
CREATE POLICY "insert_own_view" ON destination_views FOR INSERT WITH CHECK (auth.uid() = "userId");
CREATE POLICY "read_own_views"  ON destination_views FOR SELECT USING (auth.uid() = "userId");

-- ─── VUE TRENDING ────────────────────────────────────────────
-- Score = vues 30j × 1 + favoris × 3 + programmes créés × 5
CREATE OR REPLACE VIEW trending_destinations AS
SELECT
  d.*,
  COALESCE(v.recent_views, 0)            AS recent_views,
  COALESCE(f.recent_favorites, 0)        AS recent_favorites,
  (
    COALESCE(v.recent_views, 0) * 1 +
    COALESCE(f.recent_favorites, 0) * 3 +
    d.programs_count * 5
  ) AS trending_score
FROM explorer_destinations d
LEFT JOIN (
  SELECT "destId", COUNT(*) AS recent_views
  FROM destination_views
  WHERE "viewedAt" > now() - INTERVAL '30 days'
  GROUP BY "destId"
) v ON v."destId" = d.id
LEFT JOIN (
  SELECT "destId", COUNT(*) AS recent_favorites
  FROM user_favorites
  GROUP BY "destId"
) f ON f."destId" = d.id
ORDER BY trending_score DESC;

-- ─── FONCTION : INCRÉMENTER PROGRAMMES ───────────────────────
CREATE OR REPLACE FUNCTION increment_destination_programs(dest_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE explorer_destinations
  SET programs_count = programs_count + 1
  WHERE id = dest_id;
END;
$$;

-- ─── FONCTION : INCRÉMENTER VUES ─────────────────────────────
CREATE OR REPLACE FUNCTION increment_destination_views(dest_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE explorer_destinations
  SET views = views + 1
  WHERE id = dest_id;
END;
$$;
