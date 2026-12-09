-- ════════════════════════════════════════════════════════════════════
-- 002 · Marathi (मराठी) translations for database content.
-- Empty *_mr values fall back to English on the Marathi site.
-- ════════════════════════════════════════════════════════════════════

alter table rooms          add column if not exists name_mr text;
alter table rooms          add column if not exists tagline_mr text;
alter table rooms          add column if not exists description_mr text;
alter table menu_items     add column if not exists name_mr text;
alter table menu_items     add column if not exists description_mr text;
alter table gallery_images add column if not exists alt_mr text;
alter table testimonials   add column if not exists body_mr text;

-- ── Tour spaces ─────────────────────────────────────────────────────
update rooms r set name_mr = v.n, tagline_mr = v.t, description_mr = v.d
from (values
  ('entrance', 'अंगण', 'जांभा दगड आणि फुलांचं स्वागत', 'हाताने घडवलेल्या जांभ्या दगडाच्या भिंती, कौलारू छप्पर आणि चाफ्याच्या सावलीतलं कारंजं तुमचं फार्मवर स्वागत करतं.'),
  ('garden-view-bedroom', 'बागेकडील शयनकक्ष', 'हिरवाईत जाग', 'लाकडी उतरत्या छताखालील शांत शयनकक्ष, ज्याचे फ्रेंच दरवाजे थेट बागेच्या व्हरांड्यात उघडतात.'),
  ('orchard-bedroom', 'बागबगीचा शयनकक्ष', 'लाकूड, प्रकाश आणि पानं', 'उबदार लाकडी छत आणि बाहेरच्या झाडांकडे उघडणाऱ्या उंच खिडक्या — निवांत सकाळींसाठी.'),
  ('family-hall', 'कौटुंबिक हॉल', 'सर्वांसाठी जागा', 'उंच लाकडी छताखालचा संगमरवरी फरशीचा प्रशस्त हॉल — संपूर्ण गटाने एकत्र जमायला, खेळायला आणि आराम करायला.'),
  ('swimming-pool', 'जलतरण तलाव', 'निळं पाणी, मोकळं आकाश', 'दगडी डेक आणि सजवलेल्या कुंपणझुडपांनी वेढलेला मोझेकचा तलाव, मुलांसाठी वेगळ्या उथळ तलावासह.'),
  ('jhula-pavilion', 'झोपाळा मंडप', 'तलावावरचा झोका', 'मंडपात हळुवार झुलणारा पारंपरिक लाकडी झोपाळा — तलाव आणि बागेचं थेट दर्शन.'),
  ('party-pavilion', 'उत्सव मंडप', 'जेवा, नाचा, साजरं करा', 'संगमरवरी फरशी आणि म्युझिक सिस्टिम असलेला मोठा छतयुक्त मंडप — जेवण, वाढदिवस आणि गेट-टुगेदरसाठी उत्तम.'),
  ('gardens', 'बागा', 'कुंपणझुडपं, सोनेरी गवत आणि संध्याकाळ', 'कॉटेजेसच्या मधून जाणाऱ्या दगडी पायवाटा, सोनेरी गवत आणि नीटनेटकी कुंपणझुडपं — शेकोटीच्या संध्याकाळींसाठी आदर्श.')
) as v(slug, n, t, d)
where r.slug = v.slug and r.name_mr is null;

-- ── Gallery captions ────────────────────────────────────────────────
update gallery_images g set alt_mr = v.a
from (values
  ('/media/photos/exterior/srushti-entrance.webp', 'सृष्टी फार्म हाउसच्या फलकासह जांभ्या दगडाचे फार्महाऊस, चाफ्याचे झाड, कारंजे आणि फुललेली घाणेरी'),
  ('/media/photos/rooms/garden-view-bedroom.webp', 'लाकडी उतरते छत, डबल बेड आणि बागेच्या व्हरांड्यात उघडणारे फ्रेंच दरवाजे असलेला शयनकक्ष'),
  ('/media/photos/rooms/orchard-bedroom.webp', 'लाकडी छत, फ्रेम केलेले चित्र आणि हिरवाईकडे उघडणाऱ्या उंच खिडक्या असलेला शयनकक्ष'),
  ('/media/photos/rooms/family-hall.webp', 'चकचकीत संगमरवरी फरशी, दोन पंखे आणि उंच लाकडी छत असलेला प्रशस्त हॉल'),
  ('/media/photos/pool/swimming-pool.webp', 'मुलांच्या तलावासह निळा मोझेक जलतरण तलाव, दगडी डेक आणि सजवलेली कुंपणझुडपं'),
  ('/media/photos/dining/jhula-pavilion.webp', 'तलावाकडे पाहणाऱ्या मंडपातील पारंपरिक लाकडी झोपाळा'),
  ('/media/photos/dining/party-pavilion.webp', 'कौलारू छत, संगमरवरी फरशी, स्पीकर्स आणि बैठक असलेला तलावाकडे उघडणारा मोठा मंडप'),
  ('/media/photos/lawn/garden-cottages.webp', 'कॉटेजेस आणि तलावाजवळ लाल पानांची कुंपणझुडपं आणि सोनेरी गवत असलेली बाग'),
  ('/media/photos/lawn/pavilion-garden.webp', 'नीटनेटकी कुंपणझुडपं आणि दगडी तलाव-डेकमागील मोकळा मंडप, नाट्यमय आकाशाखाली')
) as v(url, a)
where g.url = v.url and g.alt_mr is null;

-- ── Menu ────────────────────────────────────────────────────────────
update menu_items m set name_mr = v.n, description_mr = v.d
from (values
  ('Kanda Bhaji', 'कांदा भजी', 'हिरव्या चटणीसोबत कुरकुरीत कांदा भजी'),
  ('Paneer Tikka', 'पनीर टिक्का', 'तंदूरमधील पनीर, ढोबळी मिरची आणि कांदा, पुदिना डिप'),
  ('Kothimbir Vadi', 'कोथिंबीर वडी', 'वाफवून परतलेल्या कोथिंबीर-बेसनाच्या वड्या'),
  ('Chicken Sukka', 'चिकन सुक्का', 'खोबऱ्यासह कोल्हापुरी मसाल्यातील सुकं चिकन'),
  ('Fish Fry (Rava)', 'रवा फिश फ्राय', 'कोकणी मसाल्यातील रवा लावलेला हंगामी मासा'),
  ('Pithla Bhakri Plate', 'पिठलं भाकरी ताट', 'बेसनाचं पिठलं, ज्वारीची भाकरी, ठेचा आणि कांदा'),
  ('Paneer Butter Masala', 'पनीर बटर मसाला', 'टोमॅटो-बटरच्या समृद्ध ग्रेव्हीतील पनीर'),
  ('Dal Tadka & Jeera Rice', 'डाळ तडका आणि जिरा राईस', 'तुपाची फोडणी दिलेली डाळ, जिरा भात'),
  ('Kolhapuri Chicken (Tambda Rassa)', 'कोल्हापुरी चिकन (तांबडा रस्सा)', 'झणझणीत लाल कोल्हापुरी चिकन रस्सा'),
  ('Mutton Pandhra Rassa', 'मटण पांढरा रस्सा', 'कोल्हापूरचा प्रसिद्ध पांढरा मटण रस्सा'),
  ('Jowar Bhakri', 'ज्वारीची भाकरी', 'हाताने थापलेली ज्वारीची भाकरी'),
  ('Butter Roti', 'बटर रोटी', 'लोण्यासह गव्हाची तंदूरी रोटी'),
  ('Chapati (2 pcs)', 'चपाती (२ नग)', 'घरगुती मऊ गव्हाची चपाती'),
  ('Gulab Jamun (2 pcs)', 'गुलाबजाम (२ नग)', 'वेलची पाकातील गरम गुलाबजाम'),
  ('Shrikhand', 'श्रीखंड', 'केशर-वेलचीचं श्रीखंड'),
  ('Puran Poli', 'पुरणपोळी', 'तुपासह गूळ-डाळीची पुरणपोळी'),
  ('Masala Chai', 'मसाला चहा', 'आलं-वेलचीचा चहा'),
  ('Fresh Lime Soda', 'फ्रेश लिंबू सोडा', 'गोड / खारट'),
  ('Solkadhi', 'सोलकढी', 'कोकम आणि नारळाच्या दुधाची पाचक सोलकढी'),
  ('Taak (Spiced Buttermilk)', 'मसाला ताक', 'आलं आणि कोथिंबीर घातलेलं थंडगार ताक'),
  ('Kanda Poha', 'कांदा पोहे', 'कांदा, शेंगदाणे आणि लिंबू घातलेले पोहे'),
  ('Misal Pav', 'मिसळ पाव', 'फरसाण आणि पावासोबत झणझणीत मिसळ'),
  ('Upma', 'उपमा', 'भाज्या आणि कढीपत्ता घातलेला रव्याचा उपमा'),
  ('Egg Bhurji Pav', 'अंडा भुर्जी पाव', 'बटर पावासोबत मसालेदार अंडा भुर्जी')
) as v(name, n, d)
where m.name = v.name and m.name_mr is null;

-- ── Add-ons & policies (JSON settings) ─────────────────────────────
update settings set value = (
  select coalesce(jsonb_agg(
    a || jsonb_build_object('labelMr', coalesce(a->>'labelMr', case a->>'id'
      when 'breakfast' then 'नाश्ता (प्रति व्यक्ती / सकाळ)'
      when 'veg-dinner' then 'शाकाहारी जेवणाचं ताट (प्रति व्यक्ती / रात्र)'
      when 'nonveg-dinner' then 'मांसाहारी जेवणाचं ताट (प्रति व्यक्ती / रात्र)'
      when 'bonfire' then 'शेकोटी व्यवस्था (प्रति व्यक्ती / रात्र)'
      else '' end))
  ), '[]'::jsonb)
  from jsonb_array_elements(value) a
)
where key = 'addons' and jsonb_typeof(value) = 'array';

update settings set value = value
  || jsonb_build_object('cancellationMr', coalesce(value->>'cancellationMr',
       'चेक-इनच्या ७ दिवस आधीपर्यंत मोफत रद्द. ७ ते ३ दिवस आधी ५०% परतावा. चेक-इनच्या ७२ तासांच्या आत परतावा नाही.'))
  || jsonb_build_object('rulesMr', coalesce(value->'rulesMr', '[
       "चेक-इनच्या वेळी प्रत्येक प्रौढ व्यक्तीचे वैध सरकारी फोटो ओळखपत्र आवश्यक.",
       "स्थानिक नियमांनुसार मोठ्या आवाजात संगीत रात्री १० पर्यंतच.",
       "तलावाजवळ मुलांसोबत नेहमी एक प्रौढ व्यक्ती असणे आवश्यक.",
       "धूम्रपान फक्त मोकळ्या जागेत; कृपया परिसर स्वच्छ ठेवा.",
       "मालमत्तेच्या किंवा फर्निचरच्या नुकसानीची जबाबदारी पाहुण्यांची राहील."
     ]'::jsonb))
where key = 'policies';
