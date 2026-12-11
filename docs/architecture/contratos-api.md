# Contratos de API: NutriCompanion (Supabase)

**Versión:** 1.0
**Fecha:** 10 de diciembre de 2026
**Rama:** `feature/backend-contratos-er`
**Fuente de verdad:** `supabase/migrations/0001` a `0009`, `supabase/seed.sql` y las llamadas reales de `frontend/src/services/`.

Este documento describe el contrato entre el frontend, n8n/backend y la base de datos de Supabase. No inventa endpoints: cada tabla, función, permiso y mensaje de error proviene de las migraciones versionadas. Si una migración cambia una firma, un permiso o un mensaje, este documento debe actualizarse en el mismo pull request.

> **Estado de verificación:** los contratos y las garantías de RLS se revisaron de forma estática contra las migraciones con `node docs/testing/verificar_parte2.mjs`. La migración `0009` está preparada pero **no se aplicó al proyecto compartido desde este repositorio**; el equipo debe aplicarla antes de la demostración. Las pruebas de API existentes en `docs/testing/matriz-pruebas.md` se ejecutaron contra las migraciones 0001 a 0005 y 0007/0008; no se repitieron en esta sesión.

## 1. Convenciones

### 1.1 Transporte

- **Base URL:** `https://<project-ref>.supabase.co`
- **API de datos:** PostgREST en `/rest/v1/<tabla>` y `/rest/v1/rpc/<funcion>`.
- **Autenticación:** Supabase Auth. El frontend envía:
  - `apikey: <anon_key>`
  - `Authorization: Bearer <access_token>` para usuarios autenticados.
- **Formato:** JSON UTF-8. Fechas y horas en ISO 8601 con zona (por ejemplo, `2026-12-10T18:30:00.000Z`). UUID en formato canónico.
- **Roles de base de datos:** `anon` (sin sesión), `authenticated` (sesión de usuario) y `service_role` (solo servidor/n8n). El rol de negocio (`patient`, `nutritionist`, `admin`) vive en `public.profiles.role`.

### 1.2 Errores de PostgREST

Las funciones usan `raise exception` con mensajes en español. PostgREST devuelve un cuerpo con esta forma:

```json
{
  "code": "P0001",
  "details": null,
  "hint": null,
  "message": "Debes iniciar sesión para registrar una comida."
}
```

Códigos relevantes:

| Código | HTTP típico | Significado | Ejemplo |
|--------|-------------|-------------|---------|
| `P0001` | 400 | Excepción lanzada por una función o trigger | `Solo los nutriólogos pueden crear invitaciones.` |
| `23514` | 400 | Violación de `check` | `food_name` vacío o cantidad negativa |
| `23505` | 409 | Violación de unicidad | `client_request_id` duplicado, versión de plan duplicada |
| `23503` | 409 | Violación de llave foránea | Paciente o plan inexistente |
| `42501` | 403 | Permiso insuficiente | Cliente intenta leer `documents_rag` |
| `PGRST301` | 401 | Token ausente, vencido o inválido | Sesión expirada |
| `PGRST202` | 404 | Función RPC inexistente o firma incorrecta | Parámetro con nombre equivocado |

El frontend no debe mostrar el mensaje crudo de PostgreSQL. Cada servicio traduce el error a un mensaje de interfaz; los mensajes de negocio de las funciones sí son aptos para el usuario.

### 1.3 Matriz de acceso por rol

| Recurso | `anon` | Paciente | Nutriólogo | Administrador | `service_role` |
|---------|--------|----------|------------|---------------|----------------|
| `profiles` | — | propio y nutriólogo vinculado | propio y pacientes vinculados | todos (sin datos clínicos) | total |
| `nutritionists` | — | nutriólogo vinculado | propio | — | total |
| `patients` | — | propio | pacientes vinculados | — | total |
| `patient_nutritionist_relationships` | — | propias | propias | — | total |
| `invitations` | — | — | propias | — | total |
| `nutritional_plans` | — | propios no `draft` | propios | — | total |
| `plan_documents` | — | — | propios | — | total |
| `documents_rag` | — | — | — | — | total |
| `food_logs` / `food_log_items` | — | propios | pacientes vinculados | — | total |
| `tickets` | — | propios | propios | — | total |
| `reports` | — | — | propios | — | total |
| `educational_content` | — | aprobados | aprobados y propios | — | total |
| `match_documents` | — | — | — | — | sí |

Los administradores **no** tienen políticas de lectura sobre tablas clínicas. Solo consultan conteos agregados mediante `admin_platform_stats()` y perfiles mediante `profiles_select_admin`.

## 2. Tablas

### 2.1 `public.profiles`

Perfil común de todos los usuarios. Se crea automáticamente con el trigger `handle_new_user` al insertar en `auth.users`.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, FK `auth.users(id)` `on delete cascade` |
| `role` | `public.user_role` | no | `patient`; valores `patient`, `nutritionist`, `admin` |
| `full_name` | `text` | no | 2 a 120 caracteres |
| `is_active` | `boolean` | no | `true` |
| `created_at` | `timestamptz` | no | `now()` |
| `updated_at` | `timestamptz` | no | `now()`, actualizado por trigger |

**RLS:** lectura propia y de la contraparte vinculada (`profiles_select_linked`); lectura total para administradores; actualización propia y por administradores. El trigger `protect_profile_fields` impide cambiar el rol desde la aplicación y impide que un usuario desactive su propia cuenta, con los mensajes `El rol no puede modificarse desde la aplicación.` y `No puedes cambiar el estado de tu propia cuenta.`

**Operaciones del frontend:** `select` del perfil propio, `update` de `full_name`; panel de administración: `select` de todos los perfiles y `update` de `is_active`.

### 2.2 `public.nutritionists`

Datos profesionales del nutriólogo. `id` comparte el identificador de `profiles`.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, FK `profiles(id)` `on delete cascade` |
| `professional_license` | `text` | sí | máximo 50 caracteres |
| `clinic_name` | `text` | sí | máximo 120 caracteres |
| `created_at` | `timestamptz` | no | `now()` |
| `updated_at` | `timestamptz` | no | `now()` |

**RLS:** el nutriólogo ve y edita su propia fila; un paciente puede ver la fila de su nutriólogo vinculado.

### 2.3 `public.patients`

Datos de paciente. `id` comparte el identificador de `profiles`.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, FK `profiles(id)` `on delete cascade` |
| `consent_accepted_at` | `timestamptz` | no | momento de aceptación del aviso de privacidad |
| `created_at` | `timestamptz` | no | `now()` |
| `updated_at` | `timestamptz` | no | `now()` |

**RLS:** el paciente ve su propia fila; el nutriólogo ve pacientes vinculados. `consent_accepted_at` no se puede actualizar desde el cliente (`revoke update`). Si el registro no envía `consent: "true"`, el trigger rechaza la creación con `Debes aceptar el aviso de privacidad para registrarte como paciente.`

### 2.4 `public.patient_nutritionist_relationships`

Vinculación entre un paciente y un nutriólogo.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `patient_id` | `uuid` | no | FK `patients(id)` `on delete cascade` |
| `nutritionist_id` | `uuid` | no | FK `nutritionists(id)` `on delete cascade` |
| `status` | `text` | no | `active`; valores `active`, `ended` |
| `started_at` | `timestamptz` | no | `now()` |
| `ended_at` | `timestamptz` | sí | consistente con `status` |
| `created_at` | `timestamptz` | no | `now()` |
| `updated_at` | `timestamptz` | no | `now()` |

**Restricciones:** un índice único parcial impide duplicar una vinculación activa para el mismo par. La restricción `relationship_end_consistency` exige que `ended_at` exista si y solo si `status = 'ended'`.

**RLS:** ambas partes pueden leer sus vinculaciones y terminarlas; no se puede reactivar una vinculación desde el cliente.

### 2.5 `public.invitations`

Invitaciones de un solo uso. Solo se almacena el hash SHA-256 del código; el código en claro se devuelve una vez al nutriólogo.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `nutritionist_id` | `uuid` | no | FK `nutritionists(id)` `on delete cascade` |
| `code_hash` | `text` | no | único |
| `expires_at` | `timestamptz` | no | posterior a `created_at` |
| `redeemed_by` | `uuid` | sí | FK `patients(id)` `on delete set null` |
| `redeemed_at` | `timestamptz` | sí | consistente con `redeemed_by` |
| `created_at` | `timestamptz` | no | `now()` |

**RLS:** el nutriólogo ve solo sus invitaciones. No hay `insert`, `update` ni `delete` para clientes: la creación y el canje pasan por las RPC.

### 2.6 `public.nutritional_plans`

Planes alimenticios versionados.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `patient_id` | `uuid` | no | FK `patients(id)` `on delete cascade` |
| `nutritionist_id` | `uuid` | no | FK `nutritionists(id)` `on delete restrict` |
| `title` | `text` | no | 3 a 150 caracteres |
| `version` | `integer` | no | mayor que 0 |
| `status` | `text` | no | `draft`; valores `draft`, `active`, `archived` |
| `created_at` | `timestamptz` | no | `now()` |
| `updated_at` | `timestamptz` | no | `now()` |

**Restricciones:** `unique (patient_id, version)` y un índice único parcial que permite **un solo plan activo por paciente**.

**RLS:** el paciente ve sus planes no borrador; el nutriólogo ve los suyos; el nutriólogo puede insertar y actualizar planes de pacientes vinculados.

### 2.7 `public.plan_documents`

Metadatos de documentos del plan. El archivo vive en el bucket privado `plan-documents`.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `uploaded_by` | `uuid` | no | FK `nutritionists(id)` `on delete restrict` |
| `patient_id` | `uuid` | sí | FK `patients(id)` `on delete cascade` |
| `plan_id` | `uuid` | sí | FK `nutritional_plans(id)` `on delete set null` |
| `scope` | `text` | no | `patient` o `general` |
| `file_name` | `text` | no | 1 a 255 caracteres |
| `mime_type` | `text` | no | `application/pdf`, `text/plain` o `text/markdown` |
| `size_bytes` | `integer` | no | 1 a 10 485 760 bytes |
| `storage_path` | `text` | no | único |
| `version` | `integer` | no | mayor que 0 |
| `status` | `text` | no | `uploaded`, `indexed`, `failed`, `superseded` |
| `approved_at` | `timestamptz` | sí | — |
| `created_at` | `timestamptz` | no | `now()` |
| `updated_at` | `timestamptz` | no | `now()` |

**Restricción de alcance:** `patient` exige `patient_id`; `general` exige `patient_id` nulo.

**RLS:** el nutriólogo ve e inserta solo sus propios documentos, con paciente vinculado y plan propio.

**Storage:** bucket privado. Las políticas permiten `insert` y `select` solo en la carpeta `<auth.uid()>/...`. Desde la migración `0009`, el bucket limita tamaño a 10 MiB y tipos MIME a PDF, texto y Markdown, además de la validación de la aplicación.

### 2.8 `public.documents_rag`

Fragmentos vectoriales para RAG. **No es accesible por clientes.**

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `plan_document_id` | `uuid` | no | FK `plan_documents(id)` `on delete cascade` |
| `patient_id` | `uuid` | sí | FK `patients(id)` `on delete cascade` |
| `scope` | `text` | no | `patient` o `general` |
| `chunk_index` | `integer` | no | mayor o igual que 0 |
| `content` | `text` | no | no vacío |
| `embedding` | `vector(1536)` | no | dimensión de `text-embedding-3-small` |
| `plan_version` | `integer` | no | mayor que 0 |
| `is_current` | `boolean` | no | `false` |
| `metadata` | `jsonb` | no | `{}` |
| `created_at` | `timestamptz` | no | `now()` |

**Restricciones:** `unique (plan_document_id, chunk_index)` y consistencia de alcance.

**Seguridad:** RLS activo, `revoke all` para `anon` y `authenticated`, sin políticas de cliente. Solo `service_role` (n8n/backend) puede leerla o escribirla. La recuperación se hace exclusivamente con `match_documents`.

### 2.9 `public.food_logs`

Registro de comidas por texto.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `patient_id` | `uuid` | no | FK `patients(id)` `on delete cascade` |
| `logged_at` | `timestamptz` | no | momento del registro |
| `meal_type` | `text` | no | `desayuno`, `colacion`, `comida`, `cena`, `otro` |
| `input_method` | `text` | no | `texto`; también `imagen`, `voz`, `manual` |
| `notes` | `text` | sí | máximo 1000 caracteres |
| `uncertainty_level` | `text` | sí | `baja`, `media`, `alta` |
| `client_request_id` | `text` | no | 8 a 100 caracteres |
| `created_at` | `timestamptz` | no | `now()` |
| `updated_at` | `timestamptz` | no | `now()` |

**Idempotencia:** `unique (patient_id, client_request_id)`. Reenviar la misma solicitud devuelve el registro existente y no crea duplicados.

**RLS:** el paciente lee, inserta, actualiza y elimina sus propios registros; el nutriólogo lee los de pacientes vinculados.

### 2.10 `public.food_log_items`

Alimentos individuales de un registro.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `food_log_id` | `uuid` | no | FK `food_logs(id)` `on delete cascade` |
| `food_name` | `text` | no | 1 a 120 caracteres |
| `quantity` | `numeric(8,2)` | sí | mayor que 0 |
| `unit` | `text` | sí | máximo 30 caracteres |
| `is_estimated` | `boolean` | no | `false` |
| `created_at` | `timestamptz` | no | `now()` |

**RLS:** lectura del paciente dueño o del nutriólogo vinculado; escritura solo del paciente dueño del registro padre.

### 2.11 `public.tickets`

Solicitudes de atención y alertas.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `patient_id` | `uuid` | no | FK `patients(id)` `on delete cascade` |
| `nutritionist_id` | `uuid` | no | FK `nutritionists(id)` `on delete cascade` |
| `created_by` | `uuid` | no | FK `profiles(id)` `on delete cascade` |
| `level` | `smallint` | no | 1 a 3; default 3 |
| `priority` | `text` | no | `baja`, `media`, `alta`, `urgente`; default `media` |
| `status` | `text` | no | `abierto`, `en_proceso`, `resuelto`; default `abierto` |
| `summary` | `text` | no | 5 a 1000 caracteres |
| `nutritionist_response` | `text` | sí | máximo 2000 caracteres |
| `created_at` | `timestamptz` | no | `now()` |
| `updated_at` | `timestamptz` | no | `now()` |
| `resolved_at` | `timestamptz` | sí | lo fija el trigger al pasar a `resuelto` |

**RLS:** el paciente ve sus tickets; el nutriólogo ve los suyos; el paciente puede insertar solo los propios (migración `0008`); el nutriólogo actualiza solo los suyos. La creación normal usa `create_support_ticket`, que valida la vinculación y fija el nivel en 3. La política de inserción por sí sola no valida `nutritionist_id`, `level` ni `status`; es una limitación conocida de integridad, no de lectura de datos clínicos.

### 2.12 `public.reports`

Reportes deterministas de seguimiento.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `patient_id` | `uuid` | no | FK `patients(id)` `on delete cascade` |
| `nutritionist_id` | `uuid` | no | FK `nutritionists(id)` `on delete cascade` |
| `period_days` | `integer` | no | 7 o 30 |
| `content` | `jsonb` | no | hechos, periodo y aspectos a revisar |
| `generated_by` | `text` | no | `reglas` |
| `created_at` | `timestamptz` | no | `now()` |

**RLS:** solo el nutriólogo dueño lee sus reportes. No hay `insert` para clientes: se crean con `create_patient_report`.

### 2.13 `public.educational_content`

Biblioteca educativa con revisión humana.

| Columna | Tipo | Nulo | Default / restricción |
|---------|------|------|-----------------------|
| `id` | `uuid` | no | PK, `gen_random_uuid()` |
| `author_id` | `uuid` | no | FK `nutritionists(id)` `on delete cascade` |
| `title` | `text` | no | 3 a 150 caracteres |
| `summary` | `text` | no | 10 a 2000 caracteres |
| `source_name` | `text` | sí | máximo 150 caracteres |
| `source_url` | `text` | sí | debe empezar con `http://` o `https://` |
| `tags` | `text[]` | no | `{}` |
| `status` | `text` | no | `pendiente`, `aprobado`, `rechazado`; default `pendiente` |
| `reviewed_by` | `uuid` | sí | FK `nutritionists(id)` `on delete set null` |
| `reviewed_at` | `timestamptz` | sí | — |
| `created_at` | `timestamptz` | no | `now()` |
| `updated_at` | `timestamptz` | no | `now()` |

**RLS:** un paciente ve solo contenido `aprobado`; un nutriólogo ve el contenido aprobado y el que él mismo creó, y puede crear y revisar contenido. El frontend registra `reviewed_by` y `reviewed_at` al aprobar o rechazar. En la práctica, la política de `select` no muestra a un nutriólogo el contenido pendiente de otro nutriólogo; la política de `update` sí permite revisarlo si se conoce el id.

## 3. Funciones RPC

### 3.1 `create_food_log`

Registra una comida y sus alimentos en una sola transacción.

```sql
create_food_log(
  p_logged_at timestamptz,
  p_meal_type text,
  p_notes text,
  p_client_request_id text,
  p_items jsonb
) returns uuid
```

| Parámetro | Tipo | Obligatorio | Validación |
|-----------|------|-------------|------------|
| `p_logged_at` | `timestamptz` | sí | Fecha/hora válida |
| `p_meal_type` | `text` | sí | `desayuno`, `colacion`, `comida`, `cena`, `otro` |
| `p_notes` | `text` | sí (puede ser `''`) | Máximo 1000 caracteres; se guarda `null` si queda vacío |
| `p_client_request_id` | `text` | sí | 8 a 100 caracteres; idempotencia por paciente |
| `p_items` | `jsonb` | sí | Arreglo de 1 a 30 objetos |

Forma de cada elemento de `p_items`:

```json
{
  "food_name": "Manzana",
  "quantity": 1,
  "unit": "pieza"
}
```

- `food_name`: texto de 1 a 120 caracteres.
- `quantity`: número mayor que 0 o `null`.
- `unit`: texto de hasta 30 caracteres o `null`.

**Seguridad:** `security invoker`; RLS de `food_logs` y `food_log_items` sigue aplicando. Solo `authenticated`; `anon` recibe permiso denegado tras `0009`.

**Respuesta:** UUID del registro creado o del existente si `p_client_request_id` ya estaba registrado para ese paciente. El frontend no necesita volver a consultar para conocer el id.

**Errores de negocio:**

| Mensaje | Causa |
|---------|-------|
| `Debes iniciar sesión para registrar una comida.` | Sin sesión |
| `Debes registrar entre 1 y 30 alimentos.` | `p_items` no es arreglo o está fuera de rango |
| `new row violates check constraint "food_logs_meal_type_check"` | Tipo de comida inválido |
| `null value in column "food_name"` | Alimento sin nombre |
| `new row violates check constraint "food_log_items_quantity_check"` | Cantidad menor o igual a cero |

**Ejemplo (supabase-js):**

```ts
const { data, error } = await supabase.rpc('create_food_log', {
  p_logged_at: new Date().toISOString(),
  p_meal_type: 'colacion',
  p_notes: 'Manzana de media tarde',
  p_client_request_id: crypto.randomUUID(),
  p_items: [{ food_name: 'Manzana', quantity: 1, unit: 'pieza' }],
});
```

### 3.2 `update_food_log`

Edita un registro propio y reemplaza todos sus alimentos en una transacción.

```sql
update_food_log(
  p_log_id uuid,
  p_logged_at timestamptz,
  p_meal_type text,
  p_notes text,
  p_items jsonb
) returns uuid
```

**Seguridad:** `security invoker`; el `update` de `food_logs` solo alcanza registros del paciente autenticado. Solo `authenticated`.

**Comportamiento:** valida que el registro exista y sea del paciente; actualiza `logged_at`, `meal_type` y `notes`; elimina los `food_log_items` anteriores e inserta el arreglo nuevo. Devuelve el UUID editado.

**Errores de negocio:**

| Mensaje | Causa |
|---------|-------|
| `Debes iniciar sesión para editar una comida.` | Sin sesión |
| `No se encontró el registro.` | El id no existe o no pertenece al paciente |
| `Debes registrar entre 1 y 30 alimentos.` | Arreglo vacío o con más de 30 elementos |

**Ejemplo:**

```ts
await supabase.rpc('update_food_log', {
  p_log_id: logId,
  p_logged_at: new Date().toISOString(),
  p_meal_type: 'cena',
  p_notes: 'Nota corregida',
  p_items: [{ food_name: 'Sopa', quantity: 1, unit: 'taza' }],
});
```

### 3.3 `create_invitation`

Genera un código de invitación de un solo uso para el nutriólogo autenticado.

```sql
create_invitation(p_expires_in_days integer default 7) returns text
```

| Parámetro | Tipo | Obligatorio | Validación |
|-----------|------|-------------|------------|
| `p_expires_in_days` | `integer` | no (default 7) | Entre 1 y 30 |

**Seguridad:** `security definer`; comprueba que `auth.uid()` exista en `public.nutritionists`. Solo `authenticated`; `anon` recibe permiso denegado tras `0009`.

**Comportamiento:** genera un código aleatorio de 64 caracteres hexadecimales, guarda solo `sha256(code)` en `invitations.code_hash` y devuelve el código en claro **una única vez**. El frontend debe mostrarlo y permitir copiarlo; no se puede recuperar después.

**Errores de negocio:**

| Mensaje | Causa |
|---------|-------|
| `Solo los nutriólogos pueden crear invitaciones.` | El usuario no es nutriólogo |
| `La vigencia de la invitación debe estar entre 1 y 30 días.` | `p_expires_in_days` fuera de rango |

**Respuesta:** `string` de 64 caracteres.

### 3.4 `redeem_invitation`

Canjea una invitación y crea la vinculación activa.

```sql
redeem_invitation(p_code text) returns uuid
```

| Parámetro | Tipo | Obligatorio | Validación |
|-----------|------|-------------|------------|
| `p_code` | `text` | sí | Exactamente 64 caracteres |

**Seguridad:** `security definer`; exige sesión de paciente. Solo `authenticated`; `anon` recibe permiso denegado tras `0009`.

**Comportamiento:** busca por hash con `for update` para evitar canjes concurrentes; rechaza códigos usados o vencidos; marca `redeemed_by` y `redeemed_at`; inserta la relación activa si no existía. Devuelve el UUID del nutriólogo. La invitación se consume aunque el paciente ya estuviera vinculado con ese nutriólogo.

**Errores de negocio:**

| Mensaje | Causa |
|---------|-------|
| `Debes iniciar sesión para usar una invitación.` | Sin sesión |
| `Solo los pacientes pueden vincularse con un nutriólogo.` | El usuario no es paciente |
| `La invitación no es válida.` | Código nulo o con longitud distinta de 64 |
| `La invitación no es válida, ya fue usada o venció.` | No existe, ya se canjeó o expiró |

**Respuesta:** UUID del nutriólogo.

### 3.5 `match_documents`

Recupera fragmentos vigentes para RAG. **No es una API de cliente.**

```sql
match_documents(
  p_query_embedding vector(1536),
  p_patient_id uuid,
  p_match_count integer default 5,
  p_min_similarity double precision default 0.5
) returns table (
  id uuid,
  plan_document_id uuid,
  content text,
  metadata jsonb,
  similarity double precision
)
```

| Parámetro | Tipo | Obligatorio | Validación |
|-----------|------|-------------|------------|
| `p_query_embedding` | `vector(1536)` | sí | Embedding de `text-embedding-3-small` |
| `p_patient_id` | `uuid` | sí | Identidad del paciente validada por el backend/n8n |
| `p_match_count` | `integer` | no (default 5) | Se limita a 1..10 |
| `p_min_similarity` | `double precision` | no (default 0.5) | Similitud coseno mínima |

**Seguridad:** `security invoker`; `revoke execute` para `public`, `anon` y `authenticated`; `grant execute` solo a `service_role`. El navegador nunca debe llamarla. La autorización no depende del modelo: `p_patient_id` lo determina el backend a partir de la sesión validada.

**Comportamiento:** devuelve solo fragmentos `is_current` del paciente o de alcance `general`, con similitud coseno mayor o igual a `p_min_similarity`, ordenados de mayor a menor similitud y limitados a 10.

**Error de cliente:** `42501 permission denied for function match_documents` (HTTP 403).

### 3.6 `set_active_plan`

Activa un plan y archiva el plan activo anterior del mismo paciente.

```sql
set_active_plan(p_plan_id uuid) returns uuid
```

**Seguridad:** `security invoker`. Solo el nutriólogo dueño del plan puede activarlo; las políticas RLS impiden que otro usuario actualice el plan. Solo `authenticated`.

**Errores de negocio:**

| Mensaje | Causa |
|---------|-------|
| `No se encontró el plan.` | UUID inexistente |
| `Solo el nutriólogo del plan puede activarlo.` | El usuario no es el dueño |

### 3.7 `create_support_ticket`

Crea una solicitud de atención para el paciente autenticado y la asocia con su nutriólogo activo.

```sql
create_support_ticket(p_summary text, p_priority text) returns uuid
```

| Parámetro | Tipo | Obligatorio | Validación |
|-----------|------|-------------|------------|
| `p_summary` | `text` | sí | 5 a 1000 caracteres |
| `p_priority` | `text` | sí | `baja`, `media`, `alta`, `urgente` |

**Seguridad:** `security invoker`; el paciente debe estar vinculado. La migración `0008` añade la política de inserción necesaria. Solo `authenticated`.

**Errores de negocio:**

| Mensaje | Causa |
|---------|-------|
| `Debes iniciar sesión para solicitar atención.` | Sin sesión |
| `Necesitas estar vinculado con un nutriólogo para solicitar atención.` | Sin vinculación activa |

### 3.8 `create_patient_report`

Genera un reporte determinista de 7 o 30 días.

```sql
create_patient_report(p_patient_id uuid, p_period_days integer) returns uuid
```

**Seguridad:** `security definer`; exige nutriólogo y vinculación activa con el paciente. Solo `authenticated`.

**Contenido generado (`reports.content`):**

- `periodo_dias`, `periodo_inicio`, `periodo_fin`.
- `hechos_registrados`: comidas registradas, días con registros, comidas por tipo, último registro y solicitudes abiertas.
- `aspectos_a_revisar`: aviso cuando hay menos de 3 días con registros; no se interpreta como incumplimiento.
- `nota`: indica que el reporte se calcula con reglas y no incluye observaciones de IA.

**Errores de negocio:**

| Mensaje | Causa |
|---------|-------|
| `Solo los nutriólogos pueden generar reportes.` | El usuario no es nutriólogo |
| `El paciente no está vinculado con usted.` | Sin vinculación activa |
| `El periodo debe ser de 7 o 30 días.` | Periodo distinto |

### 3.9 `admin_platform_stats`

Devuelve conteos agregados para el panel de administración, sin datos clínicos individuales.

```sql
admin_platform_stats() returns jsonb
```

**Seguridad:** `security definer`; comprueba `current_app_role() = 'admin'`. Solo `authenticated`.

**Respuesta:**

```json
{
  "usuarios_total": 7,
  "nutriologos": 1,
  "pacientes": 5,
  "cuentas_inactivas": 0,
  "vinculaciones_activas": 4,
  "planes_activos": 4,
  "registros_de_comidas_7_dias": 10,
  "solicitudes_abiertas": 1,
  "contenido_pendiente_revision": 1
}
```

Los valores del ejemplo corresponden al `seed.sql`; no son una promesa de producción.

**Error de negocio:** `Solo administradores pueden consultar estas estadísticas.` (HTTP 400).

### 3.10 Funciones internas

| Función | Uso | Acceso |
|---------|-----|--------|
| `are_linked(p_user_a uuid, p_user_b uuid) returns boolean` | Comprueba vinculación activa en cualquier orden; la usan políticas RLS | `authenticated` y `service_role` tras `0009` |
| `current_app_role() returns public.user_role` | Devuelve el rol del usuario autenticado sin recursión de RLS | `authenticated` y `service_role` tras `0009` |
| `handle_new_user()` | Trigger de `auth.users`; crea perfil, nutriólogo o paciente | Trigger; no se invoca como RPC |
| `protect_profile_fields()` | Trigger que protege `role` e `is_active` | Trigger |
| `set_updated_at()` | Trigger de `updated_at` | Trigger |
| `set_ticket_timestamps()` | Trigger de `updated_at` y `resolved_at` de tickets | Trigger |

## 4. Autenticación usada por el frontend

El frontend usa Supabase Auth directamente; no hay endpoints propios de autenticación en este repositorio.

| Flujo | Llamada del SDK | Resultado |
|-------|-----------------|-----------|
| Registro | `supabase.auth.signUp({ email, password, options: { data: { role, full_name, consent } } })` | Crea `auth.users`; el trigger crea `profiles` y la fila de rol |
| Inicio de sesión | `supabase.auth.signInWithPassword({ email, password })` | Sesión con `access_token` |
| Cierre de sesión | `supabase.auth.signOut()` | Elimina la sesión local |
| Recuperación | `supabase.auth.resetPasswordForEmail(email, { redirectTo })` | Envía correo con enlace |
| Restablecimiento | `supabase.auth.updateUser({ password })` | Cambia la contraseña de la sesión de recuperación |

**Roles permitidos en el registro:** `patient` y `nutritionist`. Cualquier otro valor se convierte en `patient`; el rol `admin` no se puede asignar desde el cliente. Un paciente debe enviar `consent: "true"`; si no, el trigger rechaza el registro.

## 5. Invariantes de seguridad

1. **RLS activo en todas las tablas `public`.** El verificador `node docs/testing/verificar_parte2.mjs` comprueba que cada `create table public.*` de las migraciones tenga su `enable row level security`.
2. **`documents_rag` no tiene acceso de clientes.** No tiene políticas; `revoke all` para `anon` y `authenticated`.
3. **`match_documents` solo la ejecuta `service_role`.** Está revocada de `public`, `anon` y `authenticated`.
4. **Los administradores no leen datos clínicos.** No hay políticas de administrador sobre tablas clínicas; solo `admin_platform_stats()` con conteos.
5. **La `service_role` nunca se usa en `frontend/`.** El frontend solo recibe `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
6. **Las funciones RPC no quedan abiertas a `anon`.** La migración `0009` revoca `PUBLIC` y `anon`, y concede a `authenticated`/`service_role` según corresponda.
7. **Los archivos del plan son privados.** Bucket `plan-documents`, políticas por carpeta de usuario y límites de 10 MiB y MIME desde `0009`.
8. **Los datos de demostración son ficticios.** `supabase/seed.sql` usa correos `@example.com`, UUID fijos y una contraseña documentada como solo para demostración.

## 6. Pruebas y evidencias

| Verificación | Comando | Resultado |
|--------------|---------|-----------|
| Invariantes de RLS, permisos, seed y entregables | `node docs/testing/verificar_parte2.mjs` | 30/30 en la revisión estática de la rama |
| TypeScript | `cd frontend && npm run typecheck` | Ver resultado en el pull request |
| Build de producción | `cd frontend && npm run build` | Ver resultado en el pull request |
| Pruebas de API contra Supabase | `docs/testing/pruebas_autorizacion.ps1` y `pruebas_0007.ps1` | Resultados reales en `docs/testing/matriz-pruebas.md` |

La revisión estática no sustituye la ejecución contra el proyecto compartido. Antes de la demostración, el equipo debe aplicar `0009` y repetir las pruebas de autorización para confirmar que los permisos quedaron como se documentan.

## 7. Cambios incompatibles

Cualquier cambio en estos contratos requiere:

1. Una migración nueva (no editar una migración ya aplicada).
2. Actualizar este documento y el diagrama ER.
3. Ejecutar `node docs/testing/verificar_parte2.mjs`.
4. Ejecutar `npm run typecheck` y `npm run build`.
5. Registrar el resultado real en `docs/testing/matriz-pruebas.md` y en el pull request.
