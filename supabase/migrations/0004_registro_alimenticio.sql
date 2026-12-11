-- 0004: registro alimenticio por texto (imagen y voz se incorporan en la fase multimodal).
-- client_request_id garantiza idempotencia: reenviar la misma solicitud no crea registros duplicados.

create table public.food_logs (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  logged_at timestamptz not null,
  meal_type text not null check (meal_type in ('desayuno', 'colacion', 'comida', 'cena', 'otro')),
  input_method text not null default 'texto' check (input_method in ('texto', 'imagen', 'voz', 'manual')),
  notes text check (char_length(notes) <= 1000),
  uncertainty_level text check (uncertainty_level in ('baja', 'media', 'alta')),
  client_request_id text not null check (char_length(client_request_id) between 8 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint food_logs_idempotency_key unique (patient_id, client_request_id)
);

create index food_logs_patient_date_idx on public.food_logs (patient_id, logged_at desc);

create trigger food_logs_set_updated_at
before update on public.food_logs
for each row execute function public.set_updated_at();

create table public.food_log_items (
  id uuid primary key default gen_random_uuid(),
  food_log_id uuid not null references public.food_logs (id) on delete cascade,
  food_name text not null check (char_length(food_name) between 1 and 120),
  quantity numeric(8, 2) check (quantity > 0),
  unit text check (char_length(unit) <= 30),
  is_estimated boolean not null default false,
  created_at timestamptz not null default now()
);

create index food_log_items_log_idx on public.food_log_items (food_log_id);

alter table public.food_logs enable row level security;

create policy food_logs_select_patient
on public.food_logs for select to authenticated
using (patient_id = auth.uid());

create policy food_logs_select_nutritionist
on public.food_logs for select to authenticated
using (public.are_linked(patient_id, auth.uid()));

create policy food_logs_insert_patient
on public.food_logs for insert to authenticated
with check (patient_id = auth.uid());

create policy food_logs_update_patient
on public.food_logs for update to authenticated
using (patient_id = auth.uid())
with check (patient_id = auth.uid());

create policy food_logs_delete_patient
on public.food_logs for delete to authenticated
using (patient_id = auth.uid());

alter table public.food_log_items enable row level security;

create policy food_log_items_select
on public.food_log_items for select to authenticated
using (
  exists (
    select 1 from public.food_logs f
    where f.id = food_log_id
      and (f.patient_id = auth.uid() or public.are_linked(f.patient_id, auth.uid()))
  )
);

create policy food_log_items_insert_patient
on public.food_log_items for insert to authenticated
with check (
  exists (select 1 from public.food_logs f where f.id = food_log_id and f.patient_id = auth.uid())
);

create policy food_log_items_update_patient
on public.food_log_items for update to authenticated
using (
  exists (select 1 from public.food_logs f where f.id = food_log_id and f.patient_id = auth.uid())
)
with check (
  exists (select 1 from public.food_logs f where f.id = food_log_id and f.patient_id = auth.uid())
);

create policy food_log_items_delete_patient
on public.food_log_items for delete to authenticated
using (
  exists (select 1 from public.food_logs f where f.id = food_log_id and f.patient_id = auth.uid())
);
