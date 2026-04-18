-- ─── EXPLORER DESTINATIONS ───────────────────────────────────
create table if not exists explorer_destinations (
  id           uuid primary key default uuid_generate_v4(),
  name         text not null,
  category     text not null check (category in ('Nature','Culture','Plage','Aventure','Gastronomie')),
  "imageUrl"   text not null,
  description  text not null,
  "budgetLevel" text not null default '$$' check ("budgetLevel" in ('$','$$','$$$')),
  "bestTime"   text not null,
  duration     text not null,
  experiences  text[] not null default '{}',
  "createdAt"  timestamptz not null default now()
);

-- ─── USER FAVORITES ──────────────────────────────────────────
create table if not exists user_favorites (
  id        uuid primary key default uuid_generate_v4(),
  "userId"  uuid not null references auth.users(id) on delete cascade,
  "destId"  uuid not null references explorer_destinations(id) on delete cascade,
  unique("userId", "destId")
);

alter table explorer_destinations enable row level security;
alter table user_favorites         enable row level security;

create policy "public_read_destinations" on explorer_destinations for select using (true);
create policy "own_favorites"            on user_favorites         for all    using (auth.uid() = "userId");

-- ─── DONNÉES INITIALES ───────────────────────────────────────
insert into explorer_destinations (name, category, "imageUrl", description, "budgetLevel", "bestTime", duration, experiences) values
('Japon',           'Culture',     'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=800', 'Un voyage entre tradition millénaire et modernité futuriste. Des temples zen de Kyoto aux néons de Tokyo, le Japon ne ressemble à nulle part ailleurs.', '$$$', 'Mars–Avril (cerisiers)', '10–14 jours', ARRAY['Cerisiers en fleurs à Kyoto','Quartier Shibuya la nuit','Mont Fuji au lever du soleil','Cuisine kaiseki','Temple Senso-ji à Asakusa']),
('Islande',         'Nature',      'https://images.unsplash.com/photo-1476610282025-1886c99c8511?q=80&w=800', 'Aurores boréales, geysers, glaciers et fjords sauvages. L''Islande est la destination ultime pour les amoureux de la nature brute.', '$$$', 'Sept–Mars (aurores)', '7–10 jours', ARRAY['Aurores boréales','Geysir Strokkur','Glacier Vatnajökull','Blue Lagoon','Route 1 – Ring Road']),
('Costa Rica',      'Aventure',    'https://images.unsplash.com/photo-1517411032315-54ef2cb783bb?q=80&w=800', 'Jungle tropicale, volcans actifs et biodiversité exceptionnelle. Le Costa Rica est le paradis de l''éco-aventure.', '$$',  'Déc–Avril (saison sèche)', '8–12 jours', ARRAY['Zip-line en forêt tropicale','Volcan Arenal','Plages de Manuel Antonio','Observation de toucans','Rafting en eaux vives']),
('Maldives',        'Plage',       'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?q=80&w=800', 'Eaux turquoise, sable blanc immaculé et bungalows sur pilotis. Les Maldives incarnent le luxe et la sérénité absolus.', '$$$', 'Nov–Avril', '5–7 jours',   ARRAY['Bungalow sur pilotis','Snorkeling avec raies Manta','Couchers de soleil sur l''océan','Plongée sous-marine','Dîner sur la plage privée']),
('Toscane',         'Gastronomie', 'https://images.unsplash.com/photo-1543722530-d2c3201371e7?q=80&w=800', 'Collines dorées, vignobles à perte de vue et villages médiévaux. La Toscane est le berceau de la gastronomie italienne et de l''art de vivre.', '$$',  'Avr–Juin · Sept–Oct', '7–10 jours', ARRAY['Dégustation de Chianti à Greve','Visite de Florence et des Uffizi','Village médiéval de San Gimignano','Cours de cuisine toscane','Truffes noires de Norcia']),
('Nouvelle-Zélande','Nature',      'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=800', 'Fjords majestueux, volcans, plages et hobbit holes. La Nouvelle-Zélande est un terrain de jeu naturel d''une diversité époustouflante.', '$$$', 'Déc–Fév (été austral)', '14–21 jours', ARRAY['Milford Sound en bateau','Tongariro Alpine Crossing','Hobbiton à Matamata','Bungee jumping à Queenstown','Sky Tower à Auckland']),
('Thaïlande',       'Plage',       'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?q=80&w=800', 'Temples bouddhistes dorés, îles paradisiaques et street food légendaire. La Thaïlande séduit par son accueil chaleureux et sa diversité.', '$',   'Nov–Fév (saison sèche)', '10–14 jours', ARRAY['Temple Wat Phra Kaew à Bangkok','Îles de Koh Phi Phi','Massage thaï traditionnel','Street food à Chiang Mai','Full Moon Party à Koh Phangan']),
('Pérou',           'Aventure',    'https://images.unsplash.com/photo-1526392060635-9d6019884377?q=80&w=800', 'Le Machu Picchu, la vallée sacrée des Incas et l''Amazonie. Le Pérou est un voyage dans le temps au cœur de l''une des plus grandes civilisations de l''histoire.', '$$',  'Avr–Oct (saison sèche)', '10–14 jours', ARRAY['Machu Picchu au lever du soleil','Trek Inca Trail 4 jours','Lac Titicaca et îles flottantes','Cuisine péruvienne (ceviche, lomo saltado)','Survol des lignes de Nazca']),
('Maroc',           'Culture',     'https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?q=80&w=800', 'Médinas labyrinthiques, dunes du Sahara et cuisine épicée. Le Maroc est un choc des sens inoubliable entre l''Atlantique et le désert.', '$',   'Mars–Mai · Sept–Nov', '7–10 jours', ARRAY['Médina de Marrakech et Djemaa el-Fna','Dunes de Merzouga dans le Sahara','Ville bleue de Chefchaouen','Hammam traditionnel','Souk de Fès']),
('Italie',          'Gastronomie', 'https://images.unsplash.com/photo-1555992336-03a23c7b20ee?q=80&w=800', 'Pizza napolitaine, pâtes fraîches, gelato et vins d''exception. L''Italie est le pays où manger est un art de vivre que chaque région pratique différemment.', '$$',  'Avr–Juin · Sept–Oct', '10–14 jours', ARRAY['Pizza vera à Naples','Gelato à Rome','Marché Rialto à Venise','Cours de pâtes à Bologne','Vignobles du Piémont']);
