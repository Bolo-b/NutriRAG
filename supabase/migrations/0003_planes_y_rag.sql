-- 0003: planes alimenticios, documentos del plan y tabla vectorial para RAG.
-- Dimensión 1536 = salida de text-embedding-3-small (OpenAI). Si cambia el modelo, se requiere una nueva migración.
-- La tabla documents_rag solo es accesible con service_role (n8n y backend), nunca desde el navegador.

create table public.nutritional_plans (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  nutritionist_id uuid not null references public.nutritionists (id) on delete restrict,
  title text not null check (char_length(title) between 3 and 150),
  version integer not null check (version > 0),
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint nutritional_plans_version_unique unique (patient_id, version)
);

-- Solo un plan vigente por paciente.
create unique index nutritional_plans_one_active_idx
on public.nutritional_plans (patient_id)
where status = 'active';

create index nutritional_plans_nutritionist_idx on public.nutritional_plans (nutritionist_id);

create trigger nutritional_plans_set_updated_at
before update on public.nutritional_plans
for each row execute function public.set_updated_at();

create table public.plan_documents (
  id uuid primary key default gen_random_uuid(),
  uploaded_by uuid not null references public.nutritionists (id) on delete restrict,
  patient_id uuid references public.patients (id) on delete cascade,
  plan_id uuid references public.nutritional_plans (id) on delete set null,
  scope text not null check (scope in ('patient', 'general')),
  file_name text not null check (char_length(file_name) between 1 and 255),
  mime_type text not null check (mime_type in ('application/pdf', 'text/plain', 'text/markdown')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  storage_path text not null unique,
  version integer not null default 1 check (version > 0),
  status text not null default 'uploaded'
    check (status in ('uploaded', 'indexed', 'failed', 'superseded')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plan_documents_scope_consistency
    check ((scope = 'patient' and patient_id is not null) or (scope = 'general' and patient_id is null))
);

create index plan_documents_patient_idx on public.plan_documents (patient_id);
create index plan_documents_uploaded_by_idx on public.plan_documents (uploaded_by);

create trigger plan_documents_set_updated_at
before update on public.plan_documents
for each row execute function public.set_updated_at();

create table public.documents_rag (
  id uuid primary key default gen_random_uuid(),
  plan_document_id uuid not null references public.plan_documents (id) on delete cascade,
  patient_id uuid references public.patients (id) on delete cascade,
  scope text not null check (scope in ('patient', 'general')),
  chunk_index integer not null check (chunk_index >= 0),
  content text not null check (char_length(content) > 0),
  embedding vector(1536) not null,
  plan_version integer not null check (plan_version > 0),
  is_current boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint documents_rag_scope_consistency
    check ((scope = 'patient' and patient_id is not null) or (scope = 'general' and patient_id is null)),
  constraint documents_rag_chunk_unique unique (plan_document_id, chunk_index)
);

create index documents_rag_embedding_idx
on public.documents_rag using hnsw (embedding vector_cosine_ops);

create index documents_rag_patient_current_idx
on public.documents_rag (patient_id)
where is_current;

-- Recuperación semántica. La autorización NO depende del modelo: p_patient_id lo determina el backend
-- a partir de la sesión validada, y la función solo devuelve documentos vigentes del paciente o generales.
create function public.match_documents(
  p_query_embedding vector(1536),
  p_patient_id uuid,
  p_match_count integer default 5,
  p_min_similarity double precision default 0.5
)
returns table (
  id uuid,
  plan_document_id uuid,
  content text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    d.id,
    d.plan_document_id,
    d.content,
    d.metadata,
    1 - (d.embedding <=> p_query_embedding) as similarity
  from public.documents_rag d
  where d.is_current
    and (d.patient_id = p_patient_id or d.scope = 'general')
    and 1 - (d.embedding <=> p_query_embedding) >= p_min_similarity
  order by d.embedding <=> p_query_embedding
  limit least(greatest(p_match_count, 1), 10);
$$;

alter table public.documents_rag enable row level security;

revoke all on public.documents_rag from anon, authenticated;

revoke execute on function public.match_documents(vector, uuid, integer, double precision)
from public, anon, authenticated;
grant execute on function public.match_documents(vector, uuid, integer, double precision)
to service_role;

alter table public.nutritional_plans enable row level security;

create policy nutritional_plans_select_patient
on public.nutritional_plans for select to authenticated
using (patient_id = auth.uid() and status <> 'draft');

create policy nutritional_plans_select_nutritionist
on public.nutritional_plans for select to authenticated
using (nutritionist_id = auth.uid());

create policy nutritional_plans_insert_nutritionist
on public.nutritional_plans for insert to authenticated
with check (nutritionist_id = auth.uid() and public.are_linked(patient_id, auth.uid()));

create policy nutritional_plans_update_nutritionist
on public.nutritional_plans for update to authenticated
using (nutritionist_id = auth.uid())
with check (nutritionist_id = auth.uid() and public.are_linked(patient_id, auth.uid()));

alter table public.plan_documents enable row level security;

create policy plan_documents_select_uploader
on public.plan_documents for select to authenticated
using (uploaded_by = auth.uid());

create policy plan_documents_insert_uploader
on public.plan_documents for insert to authenticated
with check (
  uploaded_by = auth.uid()
  and (patient_id is null or public.are_linked(patient_id, auth.uid()))
  and (plan_id is null or exists (
    select 1 from public.nutritional_plans p
    where p.id = plan_id and p.nutritionist_id = auth.uid()
  ))
);

-- Bucket privado: los archivos no son públicos y solo el nutriólogo dueño accede a su carpeta.
insert into storage.buckets (id, name, public)
values ('plan-documents', 'plan-documents', false)
on conflict (id) do nothing;

create policy plan_documents_storage_insert
on storage.objects for insert to authenticated
with check (
  bucket_id = 'plan-documents'
  and public.current_app_role() = 'nutritionist'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy plan_documents_storage_select
on storage.objects for select to authenticated
using (
  bucket_id = 'plan-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);
