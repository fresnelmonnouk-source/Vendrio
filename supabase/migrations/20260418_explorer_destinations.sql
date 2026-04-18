-- ─────────────────────────────────────────────────────────────
-- TABLE : EXPLORER_DESTINATIONS
-- ─────────────────────────────────────────────────────────────

create table if not exists explorer_destinations (
  id              uuid primary key default uuid_generate_v4(),
  name            text not null,
  category        text not null,
  "imageUrl"      text not null,
  description     text not null,
  "budgetLevel"   text not null check ("budgetLevel" in ('$', '$$', '$$$')),
  "bestTime"      text not null,
  duration        text not null,
  experiences     jsonb not null default '[]',
  "createdAt"     timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- TABLE : USER_FAVORITES (Lien entre utilisateurs et destinations)
-- ─────────────────────────────────────────────────────────────

create table if not exists user_favorites (
  id              uuid primary key default uuid_generate_v4(),
  "userId"        uuid not null references auth.users(id) on delete cascade,
  "destId"        uuid not null references explorer_destinations(id) on delete cascade,
  "createdAt"     timestamptz not null default now(),
  unique("userId", "destId")
);

-- Sécurité
alter table explorer_destinations enable row level security;
alter table user_favorites enable row level security;

create policy "Lecture publique destinations" on explorer_destinations for select using (true);
create policy "Gestion propres favoris" on user_favorites for all using (auth.uid() = "userId");

-- ─────────────────────────────────────────────────────────────
-- SEED : DESTINATIONS DE RÊVE
-- ─────────────────────────────────────────────────────────────

insert into explorer_destinations (name, category, "imageUrl", description, "budgetLevel", "bestTime", duration, experiences)
values 
(
  'Kyoto, Japon', 
  'Culture', 
  'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=800',
  'Le cœur spirituel du Japon. Kyoto est une ville où le temps semble s''être arrêté entre temples millénaires, jardins zen et quartiers de geishas. KIKO adore : la sérénité pure qui s''en dégage à l''aube.',
  '$$',
  'Mars - Mai (Cerisiers)',
  '4-6 jours',
  '["Cérémonie du thé à Gion", "Randonnée sous les 10,000 toriis de Fushimi Inari", "Méditation zen au Temple d’Argent"]'
),
(
  'Reykjavik, Islande', 
  'Nature', 
  'https://images.unsplash.com/photo-1476610282025-1886c99c8511?q=80&w=800',
  'Une terre de glace et de feu. L''Islande offre des paysages surréalistes allant des volcans actifs aux lagunes glaciaires. KIKO adore : se baigner dans le Blue Lagoon sous une aurore boréale.',
  '$$$',
  'Septembre - Mars (Aurores)',
  '5-8 jours',
  '["Observation des baleines", "Circuit du Cercle d’Or", "Baignade thermale au Blue Lagoon"]'
),
(
  'Santorin, Grèce', 
  'Plage', 
  'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?q=80&w=800',
  'Le balcon de la Méditerranée. Ses dômes bleus et ses maisons blanchies à la chaux perchées sur la caldeira offrent le coucher de soleil le plus célèbre au monde. KIKO adore : flâner dans les ruelles d''Oia.',
  '$$$',
  'Juin - Septembre',
  '3-5 jours',
  '["Coucher de soleil à Oia", "Dégustation de vin volcanique", "Croisière privée dans la caldeira"]'
),
(
  'Toscane, Italie', 
  'Gastronomie', 
  'https://images.unsplash.com/photo-1543722530-d2c3201371e7?q=80&w=800',
  'La douceur de vivre à l''italienne. Des collines dorées, des cyprès centenaires et certains des meilleurs vins et plats au monde. KIKO adore : les déjeuners sans fin dans les fermes de l''agritourisme.',
  '$$',
  'Mai - Octobre',
  '5-7 jours',
  '["Cours de cuisine de pâtes fraîches", "Dégustation de Chianti à Sienne", "Safari truffes en forêt"]'
),
(
  'Banff, Canada', 
  'Nature', 
  'https://images.unsplash.com/photo-1517411032315-54ef2cb783bb?q=80&w=800',
  'Les Rocheuses canadiennes dans toute leur splendeur. Des lacs d''un bleu turquoise irréel entourés de sommets enneigés et d''une faune sauvage majestueuse. KIKO adore : le lever de soleil sur le Lac Moraine.',
  '$$',
  'Juillet - Août (Rando) ou Janvier (Ski)',
  '6-10 jours',
  '["Randonnée au Lac Louise", "Canoë sur le Lac Moraine", "Observation des ours et orignaux"]'
),
(
  'Chefchaouen, Maroc', 
  'Culture', 
  'https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?q=80&w=800',
  'La cité bleue du Rif. Une médina labyrinthique peinte de toutes les nuances de bleu, offrant une atmosphère paisible et hors du temps. KIKO adore : prendre un thé à la menthe avec vue sur les montagnes.',
  '$',
  'Avril - Juin',
  '2-4 jours',
  '["Exploration de la médina bleue", "Dîner sur une terrasse panoramique", "Randonnée aux cascades d’Akchour"]'
);
