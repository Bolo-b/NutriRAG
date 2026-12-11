# Revisión de RLS, permisos y secretos — Parte 2

**Fecha:** 10 de diciembre de 2026
**Rama:** `feature/backend-contratos-er`
**Alcance:** migraciones `0001` a `0009`, `supabase/seed.sql`, archivos versionados y llamadas del frontend.
**Método:** revisión estática de las migraciones y ejecución de `node docs/testing/verificar_parte2.mjs`. **No se ejecutó SQL contra el proyecto compartido de Supabase en esta sesión.**

> Esta revisión demuestra que las migraciones versionadas contienen las garantías documentadas. No sustituye la aplicación de la migración `0009` ni una prueba de autorización contra el proyecto real. Los resultados de API ya ejecutados por el equipo están en `docs/testing/matriz-pruebas.md`.

## 1. Resumen

| Comprobación | Resultado |
|--------------|-----------|
| Tablas `public` con RLS activo | 13 de 13 |
| `documents_rag` sin acceso de clientes | Cumple: `revoke all` y sin políticas |
| `match_documents` solo para `service_role` | Cumple: revocada de `public`, `anon` y `authenticated` |
| Administradores sin lectura de tablas clínicas | Cumple: solo `profiles` y conteos agregados |
| RPC con privilegio `PUBLIC` no revocado | Corregido en `0009` |
| Bucket `plan-documents` con límite de tamaño y MIME | Corregido en `0009` |
| Secretos de producción en archivos versionados | Ninguno; la contraseña demo de `seed.sql` es intencional y está marcada como solo para demostración |
| `.env` reales o llaves privadas versionadas | Ninguno |
| `service_role` en `frontend/` | Ninguna |
| Texto con codificación rota en el seed | Corregido |

**Conclusión:** las migraciones de la rama dejan la base de datos lista para la demostración en cuanto el equipo aplique `0009` y repita las pruebas de autorización. No se encontraron secretos de producción en el repositorio; la contraseña de las cuentas demo está en `seed.sql`, es intencional y debe cambiarse si el repositorio se hace público.

## 2. Inventario de tablas y RLS

| Tabla | RLS | Políticas principales | Acceso de cliente | Observación |
|-------|-----|-----------------------|-------------------|-------------|
| `profiles` | Sí | propia, vinculada, administrador | `authenticated` | También se ve el perfil de la contraparte vinculada; el trigger impide cambiar rol y autodesactivarse |
| `nutritionists` | Sí | propia, vinculada | `authenticated` | Un paciente solo ve a su nutriólogo vinculado |
| `patients` | Sí | propia, vinculada | `authenticated` | `consent_accepted_at` no se puede editar |
| `patient_nutritionist_relationships` | Sí | partes de la relación | `authenticated` | Solo se puede terminar, no reactivar |
| `invitations` | Sí | dueño | `authenticated` | Sin `insert/update/delete` de cliente |
| `nutritional_plans` | Sí | paciente no borrador, nutriólogo dueño | `authenticated` | Un plan activo por paciente |
| `plan_documents` | Sí | uploader | `authenticated` | Metadatos; archivo en bucket privado |
| `documents_rag` | Sí | ninguna | **ninguno** | `revoke all` a `anon`/`authenticated` |
| `food_logs` | Sí | paciente dueño, nutriólogo vinculado | `authenticated` | Escritura solo del paciente |
| `food_log_items` | Sí | paciente dueño, nutriólogo vinculado | `authenticated` | Escritura a través del registro padre |
| `tickets` | Sí | paciente, nutriólogo | `authenticated` | Inserción de paciente en `0008`; la RPC valida la vinculación, la política directa no |
| `reports` | Sí | nutriólogo dueño | `authenticated` | Sin `insert` de cliente; RPC definer |
| `educational_content` | Sí | aprobado o autor; revisión de nutriólogo | `authenticated` | Paciente solo ve `aprobado`; nutriólogo ve aprobados y propios |

El script verifica que cada `create table public.*` de las migraciones tenga su `alter table ... enable row level security`. Si se añade una tabla sin RLS, el script falla.

## 3. Hallazgos y acciones

### H-01 (corregido): RPC con `EXECUTE` para `PUBLIC`

**Riesgo:** las funciones de `public` heredan `EXECUTE` para `PUBLIC` y Supabase concede además a `anon` y `authenticated`. Las migraciones 0002, 0005, 0006 y 0007 revocaban solo de `anon`; el privilegio de `PUBLIC` podía mantener la función invocable sin sesión. Aunque casi todas validan `auth.uid()` o el rol, no se cumplía el principio de mínimo privilegio.

**Corrección:** `supabase/migrations/0009_endurecer_permisos_funciones.sql` revoca `PUBLIC` y `anon` de `are_linked`, `current_app_role`, `create_invitation`, `redeem_invitation`, `create_food_log`, `update_food_log`, `set_active_plan`, `create_support_ticket`, `create_patient_report`, `admin_platform_stats` y reafirma `match_documents` solo para `service_role`. Después concede a `authenticated` y `service_role` lo que cada función necesita.

**Verificación estática:** el script comprueba las revocaciones y concesiones. **Pendiente:** aplicar `0009` en el proyecto compartido y repetir las pruebas de autorización.

### H-02 (corregido): el bucket no limitaba tamaño ni tipo MIME

**Riesgo:** la aplicación validaba PDF/texto/Markdown y 10 MiB antes de subir, pero una llamada directa a Storage podía saltarse esa validación y subir otro tipo o tamaño a la carpeta propia.

**Corrección:** `0009` actualiza `storage.buckets` para `plan-documents` con `file_size_limit = 10485760`, `allowed_mime_types = ['application/pdf','text/plain','text/markdown']` y `public = false`. Las políticas de Storage siguen limitando la carpeta a `<auth.uid()>/...`.

**Verificación estática:** el script comprueba los tres valores. **Pendiente:** aplicar `0009` y probar una subida permitida y una rechazada.

### H-03 (corregido): datos ficticios con codificación rota

**Riesgo:** varios textos de `seed.sql` tenían mojibake (`demostraciÃ³n`, `CÃ³mo`, `atenciÃ³n`). Los tickets y el contenido educativo podían mostrarse mal en la interfaz.

**Corrección:** se corrigieron los textos a UTF-8 legible y se añadió una comprobación al verificador para impedir que vuelva a introducirse. También se corrigieron dos comentarios del script de pruebas de autorización.

### H-04 (residual): `0009` no está aplicada en el proyecto compartido

**PR:** https://github.com/Bolo-b/NutriRAG/pull/3 (revisores solicitados: GiovanniAE y Bolo-b).
**Estado:** pendiente. No se tuvo acceso al proyecto de Supabase desde esta sesión. La migración es idempotente y no cambia firmas ni datos; solo privilegios y límites del bucket.

**Acción antes de la demostración:**

1. Abrir Supabase → SQL Editor.
2. Ejecutar `supabase/migrations/0009_endurecer_permisos_funciones.sql` una vez.
3. Ejecutar `docs/testing/verificar_rls.sql` en el SQL Editor y comparar con los resultados esperados de cada consulta.
4. Ejecutar `node docs/testing/verificar_parte2.mjs` en el repositorio.
5. Repetir `docs/testing/pruebas_autorizacion.ps1` y confirmar que las llamadas anónimas a RPC reciben 403.
6. Registrar el resultado real en la matriz de pruebas.

### H-05 (residual): contraseña de demostración en el seed

`supabase/seed.sql` contiene la contraseña `NutriDemo2026!` para las cuentas ficticias. Está documentada como **solo para demostración** y el repositorio es privado. Si el repositorio se hace público o se reutiliza fuera de la demostración, hay que cambiar la contraseña de las cuentas demo o eliminar las cuentas antes de publicar. La contraseña no debe reutilizarse en cuentas reales.

### H-06 (residual, riesgo bajo): RLS protege filas, no columnas

**Estado:** riesgo de integridad, no de confidencialidad. Las políticas RLS deciden qué filas puede tocar un usuario, pero no limitan qué columnas puede cambiar en un `update` directo. Ejemplos:

- `tickets_update_nutritionist` permite al nutriólogo actualizar su ticket; el frontend solo envía `nutritionist_response`, `status` y `priority`, pero un cliente manipulado podría intentar cambiar otras columnas de sus propios tickets.
- `educational_content_review_nutritionist` permite a un nutriólogo actualizar contenido si conoce el id; el frontend solo envía `status`, `reviewed_by` y `reviewed_at`.
- `nutritional_plans_update_nutritionist` permite actualizar columnas del plan propio; la aplicación usa `set_active_plan` para el estado y crea borradores por inserción.

**Recomendación:** si el equipo quiere defensa en profundidad, una migración futura puede revocar `update` de tabla y conceder permisos por columna (`grant update (nutritionist_response, status, priority) on public.tickets to authenticated`) o mover las escrituras a RPC con validación explícita. No se incluyó en `0009` porque requiere probar cada flujo de escritura contra el proyecto compartido y no es un riesgo de exposición de datos.

### H-07 (residual, riesgo bajo): `are_linked` es una función interna ejecutable por usuarios autenticados

`are_linked(uuid, uuid)` es `security definer` y se usa en políticas RLS. Después de `0009` solo `authenticated` y `service_role` pueden ejecutarla. Devuelve un booleano para dos UUID dados; un usuario autenticado que conozca ambos identificadores podría comprobar si existe una vinculación. No expone nombres, datos clínicos ni listados. Se mantiene así porque las políticas RLS la necesitan; si el equipo quiere eliminar también esa señal, se puede evaluar convertirla en `security invoker` en una migración futura y repetir las pruebas de RLS.

## 4. Revisión de secretos

Comandos ejecutados:

```bash
git ls-files
git grep -nEI '(ghp_[A-Za-z0-9]{20,}|sbp_[a-f0-9]{20,}|sk-[A-Za-z0-9]{20,}|eyJ...)' -- .
node docs/testing/verificar_parte2.mjs
```

Resultados:

- **No hay** `ghp_`, `github_pat_`, `sbp_`, `sk-` ni JWT reales en archivos versionados.
- La contraseña `NutriDemo2026!` de `supabase/seed.sql` se excluye a propósito del escaneo de secretos de producción: es una credencial de demostración documentada, no una clave de servicio. Se trata en el hallazgo H-05.
- **No hay** `.env`, `.env.local`, `*.pem` ni `*.key` versionados.
- `key.txt` con las credenciales de GitHub/Supabase está **fuera del repositorio** (`/home/emif/Desktop/Admin/key.txt`) y no se subió.
- `.env.example` y `frontend/.env.example` solo contienen marcadores (`TU_...`, `GENERAR_CON_...`).
- `frontend/` no contiene `SUPABASE_SERVICE_ROLE_KEY` con un valor real.
- `.gitignore` excluye `.env`, `.env.*`, `*.pem` y `*.key`, con excepciones para los archivos de ejemplo.

Las credenciales usadas para clonar y consultar GitHub no se imprimieron en la documentación ni se guardaron en el repositorio.

## 5. Verificación ejecutada

```text
$ node docs/testing/verificar_parte2.mjs
...
30/30 verificaciones pasan.
```

El verificador comprueba:

1. Existencia y contenido de la migración `0009`.
2. Revocaciones y concesiones exactas para las 11 funciones endurecidas.
3. Que ninguna función endurecida se conceda a `anon` o `PUBLIC`.
4. Nombre, privacidad, tamaño exacto (10 MiB) y MIME exactos del bucket `plan-documents`.
5. RLS en todas las tablas `public` y ausencia de `disable row level security`.
6. Ausencia de políticas y de grants de cliente en `documents_rag` (incluida la sintaxis `ON TABLE`).
7. `match_documents` exclusiva de `service_role` y sin grants a clientes.
8. Ausencia de políticas administrativas sobre tablas clínicas.
9. Codificación del seed y presencia de un nutriólogo y cinco pacientes ficticios.
10. Existencia de contratos, diagrama ER y este documento.
11. Coincidencia de RPC, parámetros, tablas, las 111 columnas y los mensajes de `raise exception` en la documentación.
12. Ausencia de secretos reales (incluidos `.env.example`, `sb_secret_` y `sb_publishable_`), `.env`, llaves privadas y archivos de credenciales versionados.
13. Ausencia de `service_role` en `frontend/`.

La comprobación contra la base real se hace con `docs/testing/verificar_rls.sql`; cada consulta incluye su resultado esperado.

**Prueba de mutaciones del verificador:** se alteró una copia temporal del repositorio de nueve formas distintas y el verificador falló en los nueve casos:

1. `grant execute` de `match_documents` a `authenticated`.
2. `file_size_limit = 999` en el bucket.
3. `where id = 'otro-bucket'` en el bucket.
4. `grant select on table public.documents_rag to authenticated`.
5. Un JWT falso en `.env.example`.
6. Una columna renombrada en el diagrama ER.
7. Eliminar el `grant execute` de `create_invitation`.
8. `alter table public.documents_rag disable row level security`.
9. Cambiar un mensaje de `raise exception` en los contratos.

Esto demuestra que el verificador no solo pasa en el estado actual, sino que detecta las regresiones que dice cubrir. La copia temporal se eliminó y no forma parte del repositorio.

## 6. Lista de verificación de la Parte 2

- [x] Revisar que ninguna tabla clínica quede sin RLS.
- [x] Revisar que `documents_rag` siga sin acceso de clientes.
- [x] Revisar que el `.env`, las claves y el token no estén en el repositorio.
- [x] Documentar los contratos de API en `docs/architecture/contratos-api.md`.
- [x] Generar el diagrama entidad-relación en `docs/diagrams/`.
- [x] Preparar el endurecimiento de permisos y del bucket (`0009`).
- [ ] Aplicar `0009` en el proyecto compartido y repetir las pruebas de autorización.
- [ ] Obtener la aprobación de un integrante distinto al autor en el PR #3.

La aprobación del pull request y la aplicación de `0009` son pasos humanos del equipo; no se marcan como hechos hasta que ocurran.
