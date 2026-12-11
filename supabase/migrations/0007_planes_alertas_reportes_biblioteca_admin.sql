-- 0007: activación de planes, solicitudes de atención (tickets), reportes de seguimiento,
-- biblioteca educativa y estadísticas agregadas para el administrador.
-- Ningún rol administrativo lee registros clínicos individuales: solo conteos agregados.

-- Planes: activa un plan y archiva el anterior en una sola transacción.
create function public.set_active_plan(p_plan_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_patient uuid;
  v_nutritionist uuid;
begin
  select p.patient_id, p.nutritionist_id into v_patient, v_nutritionist
  from public.nutritional_plans p
  where p.id = p_plan_id;

  if v_patient is null then
    raise exception 'No se encontró el plan.';
  end if;

  if v_nutritionist <> auth.uid() then
    raise exception 'Solo el nutriólogo del plan puede activarlo.';
  end if;

  update public.nutritional_plans
  set status = 'archived'
  where patient_id = v_patient and status = 'active' and id <> p_plan_id;

  update public.nutritional_plans
  set status = 'active'
  where id = p_plan_id;

  return p_plan_id;
end;
$$;

-- Solicitudes de atención (tickets) y alertas.
create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  nutritionist_id uuid not null references public.nutritionists (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete cascade,
  level smallint not null default 3 check (level between 1 and 3),
  priority text not null default 'media' check (priority in ('baja', 'media', 'alta', 'urgente')),
  status text not null default 'abierto' check (status in ('abierto', 'en_proceso', 'resuelto')),
  summary text not null check (char_length(summary) between 5 and 1000),
  nutritionist_response text check (char_length(nutritionist_response) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index tickets_nutritionist_status_idx on public.tickets (nutritionist_id, status);
create index tickets_patient_idx on public.tickets (patient_id);

create function public.set_ticket_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.status = 'resuelto' and old.status <> 'resuelto' then
    new.resolved_at := now();
  elsif new.status <> 'resuelto' then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

create trigger tickets_set_timestamps
before update on public.tickets
for each row execute function public.set_ticket_timestamps();

-- El paciente solicita atención: se asocia automáticamente con su nutriólogo activo.
create function public.create_support_ticket(p_summary text, p_priority text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_nutritionist uuid;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para solicitar atención.';
  end if;

  select r.nutritionist_id into v_nutritionist
  from public.patient_nutritionist_relationships r
  where r.patient_id = auth.uid() and r.status = 'active'
  limit 1;

  if v_nutritionist is null then
    raise exception 'Necesitas estar vinculado con un nutriólogo para solicitar atención.';
  end if;

  insert into public.tickets (patient_id, nutritionist_id, created_by, level, priority, summary)
  values (auth.uid(), v_nutritionist, auth.uid(), 3, p_priority, trim(p_summary))
  returning id into v_id;

  return v_id;
end;
$$;

alter table public.tickets enable row level security;

create policy tickets_select_patient
on public.tickets for select to authenticated
using (patient_id = auth.uid());

create policy tickets_select_nutritionist
on public.tickets for select to authenticated
using (nutritionist_id = auth.uid());

create policy tickets_update_nutritionist
on public.tickets for update to authenticated
using (nutritionist_id = auth.uid())
with check (nutritionist_id = auth.uid());

-- Reportes de seguimiento (cálculo determinista; el resumen con IA llegará con el workflow WF05).
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  nutritionist_id uuid not null references public.nutritionists (id) on delete cascade,
  period_days integer not null check (period_days in (7, 30)),
  content jsonb not null,
  generated_by text not null default 'reglas' check (generated_by in ('reglas')),
  created_at timestamptz not null default now()
);

create index reports_nutritionist_idx on public.reports (nutritionist_id, created_at desc);

create function public.create_patient_report(p_patient_id uuid, p_period_days integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nutritionist uuid := auth.uid();
  v_start timestamptz;
  v_content jsonb;
  v_days_with_logs integer;
  v_id uuid;
  v_pending text[] := array[]::text[];
begin
  if v_nutritionist is null or not exists (select 1 from public.nutritionists n where n.id = v_nutritionist) then
    raise exception 'Solo los nutriólogos pueden generar reportes.';
  end if;

  if not public.are_linked(p_patient_id, v_nutritionist) then
    raise exception 'El paciente no está vinculado con usted.';
  end if;

  if p_period_days not in (7, 30) then
    raise exception 'El periodo debe ser de 7 o 30 días.';
  end if;

  v_start := now() - make_interval(days => p_period_days);

  select count(distinct date_trunc('day', f.logged_at)) into v_days_with_logs
  from public.food_logs f
  where f.patient_id = p_patient_id and f.logged_at >= v_start;

  if v_days_with_logs < 3 then
    v_pending := array_append(v_pending,
      'Hubo pocos días con registros. Conviene preguntar al paciente si tuvo dificultades para registrar. No se interpreta como incumplimiento del plan.');
  end if;

  v_content := jsonb_build_object(
    'periodo_dias', p_period_days,
    'periodo_inicio', v_start,
    'periodo_fin', now(),
    'hechos_registrados', jsonb_build_object(
      'comidas_registradas', (
        select count(*) from public.food_logs f
        where f.patient_id = p_patient_id and f.logged_at >= v_start
      ),
      'dias_con_registros', v_days_with_logs,
      'comidas_por_tipo', (
        select coalesce(jsonb_object_agg(x.meal_type, x.total), '{}'::jsonb)
        from (
          select f.meal_type, count(*) as total
          from public.food_logs f
          where f.patient_id = p_patient_id and f.logged_at >= v_start
          group by f.meal_type
        ) x
      ),
      'ultimo_registro', (select max(f.logged_at) from public.food_logs f where f.patient_id = p_patient_id),
      'solicitudes_abiertas', (
        select count(*) from public.tickets t
        where t.patient_id = p_patient_id and t.status <> 'resuelto'
      )
    ),
    'aspectos_a_revisar', to_jsonb(v_pending),
    'nota', 'Este reporte se calcula con reglas y registros reales. No incluye observaciones generadas por inteligencia artificial.'
  );

  insert into public.reports (patient_id, nutritionist_id, period_days, content)
  values (p_patient_id, v_nutritionist, p_period_days, v_content)
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.create_patient_report(uuid, integer) from anon;

alter table public.reports enable row level security;

create policy reports_select_nutritionist
on public.reports for select to authenticated
using (nutritionist_id = auth.uid());

-- Biblioteca educativa: el nutriólogo crea y aprueba; el paciente solo ve contenido aprobado.
create table public.educational_content (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.nutritionists (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 150),
  summary text not null check (char_length(summary) between 10 and 2000),
  source_name text check (char_length(source_name) <= 150),
  source_url text check (source_url is null or source_url ~ '^https?://'),
  tags text[] not null default '{}',
  status text not null default 'pendiente' check (status in ('pendiente', 'aprobado', 'rechazado')),
  reviewed_by uuid references public.nutritionists (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger educational_content_set_updated_at
before update on public.educational_content
for each row execute function public.set_updated_at();

alter table public.educational_content enable row level security;

create policy educational_content_select
on public.educational_content for select to authenticated
using (status = 'aprobado' or author_id = auth.uid());

create policy educational_content_insert_nutritionist
on public.educational_content for insert to authenticated
with check (author_id = auth.uid() and exists (select 1 from public.nutritionists n where n.id = auth.uid()));

create policy educational_content_review_nutritionist
on public.educational_content for update to authenticated
using (exists (select 1 from public.nutritionists n where n.id = auth.uid()))
with check (exists (select 1 from public.nutritionists n where n.id = auth.uid()));

-- Estadísticas generales para el administrador: solo conteos, sin datos clínicos individuales.
create function public.admin_platform_stats()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.current_app_role() is distinct from 'admin' then
    raise exception 'Solo administradores pueden consultar estas estadísticas.';
  end if;

  return jsonb_build_object(
    'usuarios_total', (select count(*) from public.profiles),
    'nutriologos', (select count(*) from public.profiles where role = 'nutritionist'),
    'pacientes', (select count(*) from public.profiles where role = 'patient'),
    'cuentas_inactivas', (select count(*) from public.profiles where not is_active),
    'vinculaciones_activas', (select count(*) from public.patient_nutritionist_relationships where status = 'active'),
    'planes_activos', (select count(*) from public.nutritional_plans where status = 'active'),
    'registros_de_comidas_7_dias', (select count(*) from public.food_logs where logged_at >= now() - interval '7 days'),
    'solicitudes_abiertas', (select count(*) from public.tickets where status <> 'resuelto'),
    'contenido_pendiente_revision', (select count(*) from public.educational_content where status = 'pendiente')
  );
end;
$$;

revoke execute on function public.admin_platform_stats() from anon;
