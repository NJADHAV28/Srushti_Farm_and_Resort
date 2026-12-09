-- ════════════════════════════════════════════════════════════════════
-- Seed data — safe to re-run (uses ON CONFLICT / existence checks).
-- Run with:  npm run db:seed
--
-- Prices for the stay are the real tariff. MENU ITEMS AND MEAL ADD-ON
-- PRICES ARE SAMPLES — edit them from the admin panel before going live.
-- ════════════════════════════════════════════════════════════════════

-- ── Settings ────────────────────────────────────────────────────────
insert into settings (key, value) values
  ('pricing', '{
     "groupPrice": 6000,
     "groupSize": 10,
     "perPersonRate": 650,
     "extraPersonRate": 650,
     "maxGuests": 40,
     "maxNights": 14,
     "advanceAmount": 1000
   }'::jsonb),
  ('addons', '[
     {"id":"breakfast","label":"Breakfast (per person / morning)","pricePerPerson":150,"active":true},
     {"id":"veg-dinner","label":"Veg dinner thali (per person / night)","pricePerPerson":350,"active":true},
     {"id":"nonveg-dinner","label":"Non-veg dinner thali (per person / night)","pricePerPerson":450,"active":true},
     {"id":"bonfire","label":"Bonfire setup (per person / night)","pricePerPerson":50,"active":true}
   ]'::jsonb),
  ('contact', '{
     "phone": "",
     "whatsapp": "",
     "email": "",
     "instagram": "",
     "address": "J53V+MXP, Near Lane 2, Hanbarwadi, Maharashtra 416011"
   }'::jsonb),
  ('policies', '{
     "checkIn": "12:00 PM",
     "checkOut": "11:00 AM",
     "cancellation": "Free cancellation up to 7 days before check-in. 50% refund between 7 and 3 days. No refund within 72 hours of check-in.",
     "rules": [
       "Valid government photo ID required for every adult at check-in.",
       "Loud music is allowed until 10:00 PM in line with local rules.",
       "Children must be accompanied by an adult in and around the pool.",
       "Smoking only in the open areas; please keep the property litter-free.",
       "Guests are responsible for any damage to property or furnishings."
     ]
   }'::jsonb),
  ('hero', '{
     "videoMp4": "/media/video/hero-1080.mp4",
     "videoWebm": "/media/video/hero-1080.webm",
     "videoMobileMp4": "/media/video/hero-720.mp4",
     "poster": "/media/video/hero-poster.webp"
   }'::jsonb)
on conflict (key) do nothing;

-- ── Gallery (photos from the owner's Google Drive folder) ──────────
insert into gallery_images (url, alt, category, width, height, sort)
select * from (values
  ('/media/photos/exterior/srushti-entrance.webp', 'Laterite-stone farmhouse with the Srushti Farm House sign, a frangipani tree, fountain and flowering lantana under sunlit clouds', 'exterior', 1280, 963, 1),
  ('/media/photos/rooms/garden-view-bedroom.webp', 'Bedroom with a vaulted wooden ceiling, double bed and French doors opening onto the garden veranda', 'rooms', 1280, 960, 2),
  ('/media/photos/rooms/orchard-bedroom.webp', 'Bedroom with timber-panelled ceiling, framed art and tall windows looking out on green plants', 'rooms', 1280, 960, 3),
  ('/media/photos/rooms/family-hall.webp', 'Spacious hall with glossy marble floor, two ceiling fans and a soaring wooden ceiling', 'rooms', 1280, 960, 4),
  ('/media/photos/pool/swimming-pool.webp', 'Kidney-shaped blue mosaic swimming pool with a kids'' pool, stone deck and landscaped hedges', 'pool', 1280, 960, 5),
  ('/media/photos/dining/jhula-pavilion.webp', 'Traditional wooden jhula swing hanging in the pavilion, overlooking the swimming pool', 'dining', 963, 1280, 6),
  ('/media/photos/dining/party-pavilion.webp', 'Large covered pavilion with tiled roof, marble floor, music speakers and seating, open to the pool', 'dining', 960, 1280, 7),
  ('/media/photos/lawn/garden-cottages.webp', 'Landscaped garden with red-leaf hedges and golden grasses beside the laterite cottages and pool', 'lawn', 1280, 960, 8),
  ('/media/photos/lawn/pavilion-garden.webp', 'Open-air pavilion behind manicured hedges and a stone-paved pool deck under a dramatic sky', 'lawn', 1280, 960, 9)
) as v(url, alt, category, width, height, sort)
where not exists (select 1 from gallery_images);

-- ── Spaces for the 3D room tour ─────────────────────────────────────
insert into rooms (slug, name, tagline, description, amenities, image_url, image_alt, sort) values
  ('entrance', 'The Courtyard', 'Arrive in laterite & bloom',
   'Hand-cut laterite walls, a terracotta-tiled roof and a fountain shaded by frangipani welcome you into the farm.',
   '{parking,garden,photo}', '/media/photos/exterior/srushti-entrance.webp',
   'Srushti Farm House entrance with laterite walls, fountain and flowering plants', 1),
  ('garden-view-bedroom', 'Garden-View Bedroom', 'Wake up to green',
   'A calm bedroom under a vaulted wooden ceiling, with French doors that open straight onto the garden veranda.',
   '{bed,fan,wifi,garden}', '/media/photos/rooms/garden-view-bedroom.webp',
   'Bedroom with vaulted wooden ceiling and French doors to the garden', 2),
  ('orchard-bedroom', 'Orchard Bedroom', 'Timber, light & leaves',
   'Warm timber-panelled ceiling and tall windows framing the plants outside — made for slow mornings.',
   '{bed,fan,wifi,garden}', '/media/photos/rooms/orchard-bedroom.webp',
   'Bedroom with timber ceiling and tall windows facing greenery', 3),
  ('family-hall', 'The Family Hall', 'Room for everyone',
   'A spacious marble-floored hall beneath a soaring wooden roof — space for the whole group to gather, play and unwind.',
   '{group,fan,games,music}', '/media/photos/rooms/family-hall.webp',
   'Large hall with marble floor and wooden ceiling', 4),
  ('swimming-pool', 'The Pool', 'Blue water, open skies',
   'A kidney-shaped mosaic pool with a separate shallow kids'' pool, ringed by a stone deck and landscaped hedges.',
   '{pool,kids,photo}', '/media/photos/pool/swimming-pool.webp',
   'Blue mosaic swimming pool with kids pool and landscaped garden', 5),
  ('jhula-pavilion', 'Jhula Pavilion', 'Swing above the pool',
   'A traditional wooden jhula swings gently in the pavilion, with a front-row view of the pool and gardens.',
   '{swing,pool,photo}', '/media/photos/dining/jhula-pavilion.webp',
   'Wooden jhula swing in pavilion overlooking the pool', 6),
  ('party-pavilion', 'Celebration Pavilion', 'Dine, dance, celebrate',
   'A huge covered pavilion with marble flooring and a music system — perfect for dinners, birthdays and get-togethers.',
   '{music,dining,group}', '/media/photos/dining/party-pavilion.webp',
   'Covered pavilion with tiled roof, marble floor and speakers', 7),
  ('gardens', 'The Gardens', 'Hedges, grasses & golden hour',
   'Manicured hedges, golden grasses and stone pathways wind between the cottages — ideal for bonfire evenings.',
   '{lawn,bonfire,garden}', '/media/photos/lawn/garden-cottages.webp',
   'Landscaped garden with hedges beside the cottages', 8)
on conflict (slug) do nothing;

-- ── Sample menu (edit prices from the admin panel) ──────────────────
insert into menu_items (name, description, category, price, is_veg, sort)
select * from (values
  -- Starters
  ('Kanda Bhaji', 'Crispy onion fritters with green chutney', 'starters', 120, true, 1),
  ('Paneer Tikka', 'Clay-oven paneer, peppers and onion, mint dip', 'starters', 240, true, 2),
  ('Kothimbir Vadi', 'Steamed & pan-fried coriander gram-flour squares', 'starters', 140, true, 3),
  ('Chicken Sukka', 'Dry Kolhapuri-spiced chicken with coconut', 'starters', 280, false, 4),
  ('Fish Fry (Rava)', 'Semolina-crusted seasonal fish, Konkan masala', 'starters', 320, false, 5),
  -- Main course
  ('Pithla Bhakri Plate', 'Gram-flour pithla, jowar bhakri, thecha & onion', 'main_course', 180, true, 1),
  ('Paneer Butter Masala', 'Cottage cheese in a rich tomato-butter gravy', 'main_course', 260, true, 2),
  ('Dal Tadka & Jeera Rice', 'Yellow dal tempered with ghee, cumin rice', 'main_course', 200, true, 3),
  ('Kolhapuri Chicken (Tambda Rassa)', 'Fiery red Kolhapuri chicken curry', 'main_course', 340, false, 4),
  ('Mutton Pandhra Rassa', 'Kolhapur''s famous white mutton curry', 'main_course', 420, false, 5),
  -- Breads
  ('Jowar Bhakri', 'Hand-patted sorghum flatbread', 'breads', 30, true, 1),
  ('Butter Roti', 'Whole-wheat tandoor roti with butter', 'breads', 30, true, 2),
  ('Chapati (2 pcs)', 'Soft home-style wheat chapati', 'breads', 30, true, 3),
  -- Desserts
  ('Gulab Jamun (2 pcs)', 'Warm milk dumplings in cardamom syrup', 'desserts', 90, true, 1),
  ('Shrikhand', 'Saffron-cardamom hung curd', 'desserts', 110, true, 2),
  ('Puran Poli', 'Sweet lentil-jaggery flatbread with ghee', 'desserts', 120, true, 3),
  -- Beverages
  ('Masala Chai', 'Ginger-cardamom tea', 'beverages', 30, true, 1),
  ('Fresh Lime Soda', 'Sweet / salted', 'beverages', 70, true, 2),
  ('Solkadhi', 'Kokum & coconut milk digestive', 'beverages', 60, true, 3),
  ('Taak (Spiced Buttermilk)', 'Chilled buttermilk with ginger and coriander', 'beverages', 40, true, 4),
  -- Breakfast
  ('Kanda Poha', 'Flattened rice with onion, peanuts and lemon', 'breakfast', 70, true, 1),
  ('Misal Pav', 'Spicy sprout curry with farsan and pav', 'breakfast', 110, true, 2),
  ('Upma', 'Semolina with vegetables and curry leaves', 'breakfast', 70, true, 3),
  ('Egg Bhurji Pav', 'Masala scrambled eggs with buttered pav', 'breakfast', 110, false, 4)
) as v(name, description, category, price, is_veg, sort)
where not exists (select 1 from menu_items);

-- Testimonials intentionally left empty: add only real guest reviews from the admin panel.
