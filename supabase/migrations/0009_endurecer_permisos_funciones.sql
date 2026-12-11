-- 0009: endurecimiento de permisos de funciones y del bucket de documentos.
-- Motivo: las funciones creadas en el esquema public heredan EXECUTE para PUBLIC
-- (y Supabase concede además a anon/authenticated). Revocar solo de anon no elimina
-- el privilegio de PUBLIC. Esta migración deja cada RPC disponible únicamente para
-- los roles que la necesitan y mantiene match_documents exclusiva de service_role.
-- Es idempotente: se puede aplicar después de 0008 sin volver a crear objetos.

-- Funciones internas usadas por políticas RLS: los clientes autenticados sí las
-- necesitan para evaluar las políticas, pero anon no debe poder invocarlas.
revoke execute on function public.are_linked(uuid, uuid) from public, anon;
grant execute on function public.are_linked(uuid, uuid) to authenticated, service_role;

revoke execute on function public.current_app_role() from public, anon;
grant execute on function public.current_app_role() to authenticated, service_role;

-- RPC de vinculación.
revoke execute on function public.create_invitation(integer) from public, anon;
grant execute on function public.create_invitation(integer) to authenticated, service_role;

revoke execute on function public.redeem_invitation(text) from public, anon;
grant execute on function public.redeem_invitation(text) to authenticated, service_role;

-- RPC de registro alimenticio.
revoke execute on function public.create_food_log(timestamptz, text, text, text, jsonb) from public, anon;
grant execute on function public.create_food_log(timestamptz, text, text, text, jsonb) to authenticated, service_role;

revoke execute on function public.update_food_log(uuid, timestamptz, text, text, jsonb) from public, anon;
grant execute on function public.update_food_log(uuid, timestamptz, text, text, jsonb) to authenticated, service_role;

-- RPC de planes, solicitudes, reportes y administración.
revoke execute on function public.set_active_plan(uuid) from public, anon;
grant execute on function public.set_active_plan(uuid) to authenticated, service_role;

revoke execute on function public.create_support_ticket(text, text) from public, anon;
grant execute on function public.create_support_ticket(text, text) to authenticated, service_role;

revoke execute on function public.create_patient_report(uuid, integer) from public, anon;
grant execute on function public.create_patient_report(uuid, integer) to authenticated, service_role;

revoke execute on function public.admin_platform_stats() from public, anon;
grant execute on function public.admin_platform_stats() to authenticated, service_role;

-- Recuperación RAG: solo n8n/backend con service_role. Se reafirma por si otra
-- migración o un grant manual hubiera ampliado el privilegio.
revoke execute on function public.match_documents(extensions.vector, uuid, integer, double precision)
from public, anon, authenticated;
grant execute on function public.match_documents(extensions.vector, uuid, integer, double precision)
to service_role;

-- El bucket ya era privado; se añaden los límites que la aplicación valida para
-- que una subida directa a Storage no pueda saltarse el tipo ni el tamaño.
update storage.buckets
set public = false,
    file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf', 'text/plain', 'text/markdown']
where id = 'plan-documents';
