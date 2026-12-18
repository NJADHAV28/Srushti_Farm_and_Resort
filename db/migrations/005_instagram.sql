-- 005 · Srushti's Instagram page (only fills it in when no link was saved in Admin → Contact)
update settings
set value = jsonb_set(value, '{instagram}', '"https://www.instagram.com/srushtifarmandresort/"')
where key = 'contact' and coalesce(value->>'instagram', '') = '';
