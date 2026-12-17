-- ════════════════════════════════════════════════════════════════════
-- 004 · Real Srushti menu: thalis + breakfast (नाष्टा)
--   Replaces the earlier sample menu with the farm's printed menu card.
--   Edit prices / items afterwards in Admin → Menu.
-- ════════════════════════════════════════════════════════════════════

alter table menu_items drop constraint if exists menu_items_category_check;
alter table menu_items add constraint menu_items_category_check
  check (category in ('thali', 'starters', 'main_course', 'breads', 'desserts', 'beverages', 'breakfast'));

delete from menu_items;

insert into menu_items (name, name_mr, description, description_mr, category, price, is_veg, sort) values
  ('Mutton Thali', 'मटण थाळी',
   'Mutton plate, chicken plate, egg curry, tambda & pandhra rassa, solkadhi, 3 chapati, rice (unlimited)',
   'मटण प्लेट, चिकन प्लेट, अंडा करी, तांबडा-पांढरा रस्सा, सोलकढी, ३ चपाती, राईस (अनलिमिटेड)',
   'thali', 300, false, 1),
  ('Chicken Thali', 'चिकन थाळी',
   'Chicken plate, egg curry, tambda & pandhra rassa, solkadhi, 3 chapati, rice (unlimited)',
   'चिकन प्लेट, अंडा करी, तांबडा-पांढरा रस्सा, सोलकढी, ३ चपाती, राईस (अनलिमिटेड)',
   'thali', 250, false, 2),
  ('Shahakari (Veg) Thali', 'शाहकारी थाळी',
   'Paneer plate, mix bhaji / akkha masoor, dal tadka, solkadhi, shrikhand (1 vati), papad, 3 chapati, rice (unlimited)',
   'पनीर प्लेट, मिक्स भाजी / अख्खा मसूर, डाल तडका, सोलकढी, श्रीखंड (१ वाटी), पापड, ३ चपाती, राईस (अनलिमिटेड)',
   'thali', 250, true, 3),
  ('Tea', 'चहा', null, null, 'breakfast', 10, true, 1),
  ('Coffee', 'कॉफी', null, null, 'breakfast', 20, true, 2),
  ('Poha', 'पोहे', null, null, 'breakfast', 30, true, 3),
  ('Upma', 'उपमा', null, null, 'breakfast', 30, true, 4),
  ('Vada Pav', 'वडा पाव', null, null, 'breakfast', 25, true, 5),
  ('Kanda Bhaji', 'कांदा भजी', null, null, 'breakfast', 25, true, 6),
  ('Udid Vada', 'उडीद वडा', null, null, 'breakfast', 50, true, 7),
  ('Misal', 'मिसळ', null, null, 'breakfast', 50, true, 8);
