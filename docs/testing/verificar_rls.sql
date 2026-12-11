-- Verificación de RLS, permisos y bucket para la Parte 2.
-- Ejecutar en Supabase → SQL Editor DESPUÉS de aplicar la migración 0009.
-- Cada consulta incluye el resultado esperado. No modifica datos.

-- 1. Tablas del esquema public sin RLS.
-- Esperado: 0 filas.
select schemaname, tablename
from pg_tables
where schemaname = 'public'
  and not rowsecurity
order by tablename;

-- 2. Total de tablas public y cuántas tienen RLS.
-- Esperado: total = con_rls = 13 (puede aumentar si el equipo agrega tablas).
select
  count(*) as total_tablas,
  count(*) filter (where rowsecurity) as con_rls,
  count(*) filter (where not rowsecurity) as sin_rls
from pg_tables
where schemaname = 'public';

-- 3. Políticas de cliente sobre documents_rag.
-- Esperado: 0 filas.
select p.polname as politica
from pg_policy p
join pg_class c on c.oid = p.polrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'documents_rag'
order by p.polname;

-- 4. Privilegios de tabla sobre documents_rag.
-- Esperado: solo service_role (y el propietario) con privilegios.
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'documents_rag'
order by grantee, privilege_type;

-- 5. Privilegios de ejecución de match_documents.
-- Esperado: service_role y el propietario (postgres/supabase_admin) con EXECUTE;
-- anon/authenticated/PUBLIC sin EXECUTE.
select grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name = 'match_documents'
order by grantee, privilege_type;

-- 6. RPC de negocio ejecutables por anon o PUBLIC (excluye trigger functions).
-- Esperado: 0 filas. Las trigger functions pueden conservar EXECUTE de PUBLIC;
-- no se invocan como RPC porque devuelven trigger.
select rp.routine_name, rp.grantee, rp.privilege_type
from information_schema.routine_privileges rp
join information_schema.routines r
  on r.routine_schema = rp.routine_schema
 and r.routine_name = rp.routine_name
where rp.routine_schema = 'public'
  and rp.privilege_type = 'EXECUTE'
  and rp.grantee in ('anon', 'PUBLIC')
  and r.data_type <> 'trigger'
order by rp.routine_name, rp.grantee;

-- 7. Configuración del bucket de documentos.
-- Esperado: public = false, file_size_limit = 10485760,
-- allowed_mime_types = {application/pdf,text/plain,text/markdown}.
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'plan-documents';

-- 8. Políticas de Storage del bucket plan-documents.
-- Esperado: insert/select limitados a la carpeta del usuario autenticado.
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
  and policyname like 'plan_documents_storage_%'
order by policyname;

-- 9. Políticas que mencionan el rol admin sobre tablas clínicas.
-- Esperado: 0 filas.
select schemaname, tablename, policyname, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'patients',
    'patient_nutritionist_relationships',
    'invitations',
    'nutritional_plans',
    'plan_documents',
    'documents_rag',
    'food_logs',
    'food_log_items',
    'tickets',
    'reports'
  )
  and (
    policyname ilike '%admin%'
    or coalesce(qual, '') ilike '%admin%'
    or coalesce(with_check, '') ilike '%admin%'
  )
order by tablename, policyname;

-- 10. Funciones de negocio con EXECUTE para PUBLIC o anon (revisión general).
-- Esperado después de 0009: 0 filas. Las trigger functions se excluyen.
select rp.routine_name, rp.grantee
from information_schema.routine_privileges rp
join information_schema.routines r
  on r.routine_schema = rp.routine_schema
 and r.routine_name = rp.routine_name
where rp.routine_schema = 'public'
  and rp.privilege_type = 'EXECUTE'
  and rp.grantee in ('PUBLIC', 'anon')
  and r.data_type <> 'trigger'
order by rp.routine_name, rp.grantee;
