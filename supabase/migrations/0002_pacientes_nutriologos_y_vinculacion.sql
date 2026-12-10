-- 0002: nutriólogos, pacientes, vinculación segura mediante invitaciones y políticas RLS.
-- Los administradores no tienen políticas de lectura sobre datos clínicos.

create table public.nutritionists (
  id uuid primary key references public.profiles (id) on delete cascade,
  professional_license text check (char_length(professional_license) <= 50),
  clinic_name text check (char_length(clinic_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger nutritionists_set_updated_at
before update on public.nutritionists
for each row execute function public.set_updated_at();

create table public.patients (
  id uuid primary key references public.profiles (id) on delete cascade,
  consent_accepted_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger patients_set_updated_at
before update on public.patients
for each row execute function public.set_updated_at();

-- Crea el perfil y la fila de rol al registrarse. Solo se aceptan los roles públicos.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data ->> 'role', 'patient');
  assigned_role public.user_role;
begin
  assigned_role := case requested_role
    when 'nutritionist' then 'nutritionist'::public.user_role
    else 'patient'::public.user_role
  end;

  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    assigned_role,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Usuario nuevo')
  );

  if assigned_role = 'nutritionist' then
    insert into public.nutritionists (id) values (new.id);
  else
    if coalesce(new.raw_user_meta_data ->> 'consent', 'false') <> 'true' then
      raise exception 'Debes aceptar el aviso de privacidad para registrarte como paciente.';
    end if;
    insert into public.patients (id, consent_accepted_at) values (new.id, now());
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create table public.patient_nutritionist_relationships (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  nutritionist_id uuid not null references public.nutritionists (id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'ended')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint relationship_end_consistency check ((status = 'ended') = (ended_at is not null))
);

create unique index patient_nutritionist_active_uidx
on public.patient_nutritionist_relationships (patient_id, nutritionist_id)
where status = 'active';

create index patient_nutritionist_nutritionist_idx
on public.patient_nutritionist_relationships (nutritionist_id)
where status = 'active';

create trigger relationships_set_updated_at
before update on public.patient_nutritionist_relationships
for each row execute function public.set_updated_at();

-- Solo se guarda el hash del código; el código en claro se muestra una única vez al nutriólogo.
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  nutritionist_id uuid not null references public.nutritionists (id) on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null,
  redeemed_by uuid references public.patients (id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint invitation_redeem_consistency check ((redeemed_by is null) = (redeemed_at is null)),
  constraint invitation_expiry_after_creation check (expires_at > created_at)
);

create index invitations_nutritionist_idx on public.invitations (nutritionist_id);

-- Indica si un paciente y un nutriólogo tienen una vinculación activa (en cualquier orden de argumentos).
create function public.are_linked(p_user_a uuid, p_user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.patient_nutritionist_relationships r
    where r.status = 'active'
      and (
        (r.patient_id = p_user_a and r.nutritionist_id = p_user_b)
        or (r.patient_id = p_user_b and r.nutritionist_id = p_user_a)
      )
  );
$$;

create function public.create_invitation(p_expires_in_days integer default 7)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  if not exists (select 1 from public.nutritionists n where n.id = auth.uid()) then
    raise exception 'Solo los nutriólogos pueden crear invitaciones.';
  end if;

  if p_expires_in_days not between 1 and 30 then
    raise exception 'La vigencia de la invitación debe estar entre 1 y 30 días.';
  end if;

  v_code := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  insert into public.invitations (nutritionist_id, code_hash, expires_at)
  values (
    auth.uid(),
    encode(sha256(convert_to(v_code, 'UTF8')), 'hex'),
    now() + make_interval(days => p_expires_in_days)
  );

  return v_code;
end;
$$;

create function public.redeem_invitation(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_patient uuid := auth.uid();
  v_invitation public.invitations%rowtype;
begin
  if v_patient is null then
    raise exception 'Debes iniciar sesión para usar una invitación.';
  end if;

  if not exists (select 1 from public.patients p where p.id = v_patient) then
    raise exception 'Solo los pacientes pueden vincularse con un nutriólogo.';
  end if;

  if p_code is null or char_length(p_code) <> 64 then
    raise exception 'La invitación no es válida.';
  end if;

  select i.* into v_invitation
  from public.invitations i
  where i.code_hash = encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
  for update;

  if not found or v_invitation.redeemed_at is not null or v_invitation.expires_at <= now() then
    raise exception 'La invitación no es válida, ya fue usada o venció.';
  end if;

  update public.invitations
  set redeemed_by = v_patient, redeemed_at = now()
  where id = v_invitation.id;

  insert into public.patient_nutritionist_relationships (patient_id, nutritionist_id)
  values (v_patient, v_invitation.nutritionist_id)
  on conflict (patient_id, nutritionist_id) where status = 'active' do nothing;

  return v_invitation.nutritionist_id;
end;
$$;

revoke execute on function public.create_invitation(integer) from anon;
revoke execute on function public.redeem_invitation(text) from anon;

alter table public.nutritionists enable row level security;

create policy nutritionists_select_self
on public.nutritionists for select to authenticated
using (id = auth.uid());

create policy nutritionists_select_linked
on public.nutritionists for select to authenticated
using (public.are_linked(auth.uid(), id));

create policy nutritionists_update_self
on public.nutritionists for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

alter table public.patients enable row level security;

create policy patients_select_self
on public.patients for select to authenticated
using (id = auth.uid());

create policy patients_select_linked
on public.patients for select to authenticated
using (public.are_linked(id, auth.uid()));

create policy patients_update_self
on public.patients for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

-- El momento del consentimiento no se puede modificar desde la aplicación.
revoke update (consent_accepted_at) on public.patients from authenticated;

alter table public.patient_nutritionist_relationships enable row level security;

create policy relationships_select_party
on public.patient_nutritionist_relationships for select to authenticated
using (patient_id = auth.uid() or nutritionist_id = auth.uid());

-- Ambas partes pueden terminar la vinculación; no se puede reactivar desde el cliente.
create policy relationships_end_by_party
on public.patient_nutritionist_relationships for update to authenticated
using (patient_id = auth.uid() or nutritionist_id = auth.uid())
with check (
  status = 'ended'
  and (patient_id = auth.uid() or nutritionist_id = auth.uid())
);

alter table public.invitations enable row level security;

create policy invitations_select_owner
on public.invitations for select to authenticated
using (nutritionist_id = auth.uid());

create policy profiles_select_linked
on public.profiles for select to authenticated
using (public.are_linked(id, auth.uid()));
