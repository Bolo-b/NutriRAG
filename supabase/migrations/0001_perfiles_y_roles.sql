-- 0001: extensión pgvector, tipo de rol, perfiles y protección de campos sensibles.
-- Un usuario nunca puede asignarse el rol de administrador desde el registro ni desde el cliente.

create extension if not exists vector with schema extensions;

create type public.user_role as enum ('patient', 'nutritionist', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'patient',
  full_name text not null check (char_length(full_name) between 2 and 120),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- SECURITY INVOKER (valor por defecto) a propósito: current_user debe reflejar al usuario que hace la petición.
create function public.protect_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'El rol no puede modificarse desde la aplicación.';
  end if;

  if new.is_active is distinct from old.is_active and auth.uid() = old.id then
    raise exception 'No puedes cambiar el estado de tu propia cuenta.';
  end if;

  return new;
end;
$$;

create trigger profiles_protect_fields
before update on public.profiles
for each row execute function public.protect_profile_fields();

-- SECURITY DEFINER para evitar recursión de RLS al consultar el rol dentro de las políticas.
create function public.current_app_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

alter table public.profiles enable row level security;

create policy profiles_select_own
on public.profiles for select to authenticated
using (id = auth.uid());

create policy profiles_select_admin
on public.profiles for select to authenticated
using (public.current_app_role() = 'admin');

create policy profiles_update_own
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy profiles_update_admin
on public.profiles for update to authenticated
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');
