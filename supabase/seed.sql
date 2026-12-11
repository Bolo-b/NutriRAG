-- Datos FICTICIOS de demostración. No contienen información clínica real.
-- Un nutriólogo y cinco pacientes. El paciente 5 no tiene vinculación: sirve para probar estados vacíos y aislamiento.
-- Contraseña de todas las cuentas de demostración: NutriDemo2026!
-- Cambiar o eliminar estas cuentas antes de cualquier uso fuera de la demostración.
-- Ejecutar después de las migraciones. Es repetible: usa IDs fijos e ON CONFLICT DO NOTHING.

-- Cuentas (el trigger handle_new_user crea perfiles, nutriólogos y pacientes)
insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, reauthentication_token
)
values
  ('10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'nutri.demo@example.com',
   extensions.crypt('NutriDemo2026!', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}',
   '{"role":"nutritionist","full_name":"Nutrióloga Demo Ana"}', now(), now(), '', '', '', '', '', ''),
  ('20000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'paciente.demo1@example.com',
   extensions.crypt('NutriDemo2026!', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}',
   '{"role":"patient","full_name":"Paciente Demo Uno","consent":"true"}', now(), now(), '', '', '', '', '', ''),
  ('20000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'paciente.demo2@example.com',
   extensions.crypt('NutriDemo2026!', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}',
   '{"role":"patient","full_name":"Paciente Demo Dos","consent":"true"}', now(), now(), '', '', '', '', '', ''),
  ('20000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'paciente.demo3@example.com',
   extensions.crypt('NutriDemo2026!', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}',
   '{"role":"patient","full_name":"Paciente Demo Tres","consent":"true"}', now(), now(), '', '', '', '', '', ''),
  ('20000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'paciente.demo4@example.com',
   extensions.crypt('NutriDemo2026!', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}',
   '{"role":"patient","full_name":"Paciente Demo Cuatro","consent":"true"}', now(), now(), '', '', '', '', '', ''),
  ('20000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'paciente.demo5@example.com',
   extensions.crypt('NutriDemo2026!', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}',
   '{"role":"patient","full_name":"Paciente Demo Cinco","consent":"true"}', now(), now(), '', '', '', '', '', '')
on conflict (id) do nothing;

-- Instancia de Auth (sin este valor el inicio de sesión no encuentra la cuenta)
update auth.users
set instance_id = '00000000-0000-0000-0000-000000000000'
where email like '%@example.com' and instance_id is null;

-- Identidades del proveedor email (necesarias para iniciar sesión con contraseña)
insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
select
  gen_random_uuid(), u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
  'email', u.id::text, now(), now(), now()
from auth.users u
where u.email like '%@example.com'
on conflict do nothing;

-- Vinculaciones activas: pacientes 1 a 4 con la nutrióloga. El paciente 5 no tiene vinculación.
insert into public.patient_nutritionist_relationships (id, patient_id, nutritionist_id, status, started_at)
values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'active', now() - interval '60 days'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'active', now() - interval '45 days'),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'active', now() - interval '30 days'),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'active', now() - interval '15 days')
on conflict (id) do nothing;

-- Planes vigentes (cada paciente con vinculación tiene un plan activo; el paciente 4 no tiene registros)
insert into public.nutritional_plans (id, patient_id, nutritionist_id, title, version, status)
values
  ('40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Plan de alimentación equilibrado (demo)', 1, 'active'),
  ('40000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Plan con mayor consumo de verduras (demo)', 1, 'active'),
  ('40000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Plan de desayunos y colaciones (demo)', 1, 'active'),
  ('40000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'Plan de inicio gradual (demo)', 1, 'active')
on conflict (id) do nothing;

-- Registros de comidas por texto (fechas relativas a la fecha de ejecución)
insert into public.food_logs (id, patient_id, logged_at, meal_type, input_method, notes, client_request_id)
values
  ('50000000-0000-4000-8000-000000000101', '20000000-0000-4000-8000-000000000001', now() - interval '2 hours', 'desayuno', 'texto', 'Desayuno ficticio de demostración', 'seed-log-101'),
  ('50000000-0000-4000-8000-000000000102', '20000000-0000-4000-8000-000000000001', now() - interval '6 hours', 'comida', 'texto', null, 'seed-log-102'),
  ('50000000-0000-4000-8000-000000000103', '20000000-0000-4000-8000-000000000001', now() - interval '26 hours', 'cena', 'texto', null, 'seed-log-103'),
  ('50000000-0000-4000-8000-000000000104', '20000000-0000-4000-8000-000000000001', now() - interval '51 hours', 'desayuno', 'texto', null, 'seed-log-104'),
  ('50000000-0000-4000-8000-000000000201', '20000000-0000-4000-8000-000000000002', now() - interval '3 hours', 'desayuno', 'texto', null, 'seed-log-201'),
  ('50000000-0000-4000-8000-000000000202', '20000000-0000-4000-8000-000000000002', now() - interval '28 hours', 'comida', 'texto', null, 'seed-log-202'),
  ('50000000-0000-4000-8000-000000000301', '20000000-0000-4000-8000-000000000003', now() - interval '4 hours', 'comida', 'texto', null, 'seed-log-301'),
  ('50000000-0000-4000-8000-000000000302', '20000000-0000-4000-8000-000000000003', now() - interval '50 hours', 'cena', 'texto', null, 'seed-log-302'),
  ('50000000-0000-4000-8000-000000000303', '20000000-0000-4000-8000-000000000003', now() - interval '75 hours', 'desayuno', 'texto', null, 'seed-log-303'),
  ('50000000-0000-4000-8000-000000000501', '20000000-0000-4000-8000-000000000005', now() - interval '24 hours', 'desayuno', 'texto', null, 'seed-log-501')
on conflict (id) do nothing;

insert into public.food_log_items (id, food_log_id, food_name, quantity, unit, is_estimated)
values
  ('60000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000101', 'Huevo', 2, 'pieza', false),
  ('60000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000101', 'Tortilla de maíz', 2, 'pieza', false),
  ('60000000-0000-4000-8000-000000000003', '50000000-0000-4000-8000-000000000101', 'Café negro', 1, 'taza', false),
  ('60000000-0000-4000-8000-000000000004', '50000000-0000-4000-8000-000000000102', 'Pollo a la plancha', 120, 'g', false),
  ('60000000-0000-4000-8000-000000000005', '50000000-0000-4000-8000-000000000102', 'Ensalada de nopales', 1, 'porción', false),
  ('60000000-0000-4000-8000-000000000006', '50000000-0000-4000-8000-000000000102', 'Frijoles', 1, 'porción', false),
  ('60000000-0000-4000-8000-000000000007', '50000000-0000-4000-8000-000000000103', 'Sopa de verduras', 1, 'taza', false),
  ('60000000-0000-4000-8000-000000000008', '50000000-0000-4000-8000-000000000103', 'Pan integral', 1, 'rebanada', false),
  ('60000000-0000-4000-8000-000000000009', '50000000-0000-4000-8000-000000000104', 'Avena', 1, 'porción', false),
  ('60000000-0000-4000-8000-000000000010', '50000000-0000-4000-8000-000000000104', 'Plátano', 1, 'pieza', false),
  ('60000000-0000-4000-8000-000000000011', '50000000-0000-4000-8000-000000000201', 'Yogurt natural', 1, 'taza', false),
  ('60000000-0000-4000-8000-000000000012', '50000000-0000-4000-8000-000000000201', 'Granola', 30, 'g', false),
  ('60000000-0000-4000-8000-000000000013', '50000000-0000-4000-8000-000000000202', 'Pescado al horno', 150, 'g', false),
  ('60000000-0000-4000-8000-000000000014', '50000000-0000-4000-8000-000000000202', 'Arroz integral', 1, 'porción', false),
  ('60000000-0000-4000-8000-000000000015', '50000000-0000-4000-8000-000000000301', 'Pechuga de pavo', 100, 'g', false),
  ('60000000-0000-4000-8000-000000000016', '50000000-0000-4000-8000-000000000301', 'Ensalada', 1, 'porción', false),
  ('60000000-0000-4000-8000-000000000017', '50000000-0000-4000-8000-000000000301', 'Aguacate', 0.5, 'pieza', false),
  ('60000000-0000-4000-8000-000000000018', '50000000-0000-4000-8000-000000000302', 'Quesadilla de flor de calabaza', 2, 'pieza', false),
  ('60000000-0000-4000-8000-000000000019', '50000000-0000-4000-8000-000000000303', 'Huevo revuelto', 2, 'pieza', false),
  ('60000000-0000-4000-8000-000000000020', '50000000-0000-4000-8000-000000000303', 'Fruta', 1, 'porción', false),
  ('60000000-0000-4000-8000-000000000021', '50000000-0000-4000-8000-000000000501', 'Café con leche', 1, 'taza', false)
on conflict (id) do nothing;

-- Administrador demo (cuenta ficticia). Se crea con el trigger como paciente y despuÃ©s se cambia el rol con permisos de la base.
insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, reauthentication_token, instance_id
)
values (
  '10000000-0000-4000-8000-000000000009', 'authenticated', 'authenticated', 'admin.demo@example.com',
  extensions.crypt('NutriDemo2026!', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}',
  '{"role":"patient","full_name":"Administrador Demo","consent":"true"}', now(), now(), '', '', '', '', '', '',
  '00000000-0000-0000-0000-000000000000'
)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
  'email', u.id::text, now(), now(), now()
from auth.users u
where u.email = 'admin.demo@example.com'
on conflict do nothing;

delete from public.patients where id = '10000000-0000-4000-8000-000000000009';
update public.profiles set role = 'admin' where id = '10000000-0000-4000-8000-000000000009';

-- Solicitudes de atenciÃ³n (ficticias): una abierta y una resuelta
insert into public.tickets (id, patient_id, nutritionist_id, created_by, level, priority, status, summary, nutritionist_response, resolved_at)
values
  ('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 3, 'media', 'abierto', 'Dudas sobre cambiar el pollo por pescado en la comida (caso ficticio).', null, null),
  ('70000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 3, 'baja', 'resuelto', 'Pregunta sobre horarios de las colaciones (caso ficticio).', 'Revisado en la consulta de demostraciÃ³n.', now() - interval '1 day')
on conflict (id) do nothing;

-- Biblioteca educativa (contenido ficticio de ejemplo)
insert into public.educational_content (id, author_id, title, summary, source_name, source_url, tags, status, reviewed_by, reviewed_at)
values
  ('80000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'CÃ³mo armar un plato equilibrado (ejemplo)', 'Idea general para combinar verduras, proteÃ­na y cereales en cada comida. Material ficticio de demostraciÃ³n.', 'Material de demostraciÃ³n', null, array['plato', 'ejemplo'], 'aprobado', '10000000-0000-4000-8000-000000000001', now()),
  ('80000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'HidrataciÃ³n diaria: ideas simples (ejemplo)', 'Ideas para llevar agua durante el dÃ­a sin metas obsesivas. Material ficticio de demostraciÃ³n.', 'Material de demostraciÃ³n', null, array['agua', 'ejemplo'], 'aprobado', '10000000-0000-4000-8000-000000000001', now()),
  ('80000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Colaciones saludables (borrador)', 'Borrador pendiente de revisiÃ³n por la nutriÃ³loga. No debe mostrarse a pacientes.', 'Borrador interno', null, array['colaciones'], 'pendiente', null, null)
on conflict (id) do nothing;

