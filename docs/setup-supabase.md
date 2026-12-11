# Configuración de Supabase (proyecto compartido del equipo)

Esta guía describe cómo aplicar las migraciones y configurar la autenticación en un proyecto de Supabase en la nube, usado por el equipo para desarrollo y demostración. Usa solo datos ficticios.

## 1. Crear el proyecto (una sola persona del equipo)
1. Entrar a https://supabase.com y crear **New project** (nombre sugerido: `nutricompanion-dev`).
2. Guardar la contraseña de la base de datos en un gestor de contraseñas. No se sube al repositorio.
3. Esperar a que el proyecto termine de aprovisionarse.

## 2. Aplicar las migraciones
Ejecutar los archivos de `supabase/migrations/` **en orden numérico**, en **SQL Editor → New query**:

1. `0001_perfiles_y_roles.sql`
2. `0002_pacientes_nutriologos_y_vinculacion.sql`
3. `0003_planes_y_rag.sql`
4. `0004_registro_alimenticio.sql`
5. `0005_registro_comidas_rpc.sql`
6. `0006_edicion_registro_comidas_rpc.sql`
7. `0007_planes_alertas_reportes_biblioteca_admin.sql`
8. `0008_tickets_insert_policy.sql`
9. `0009_endurecer_permisos_funciones.sql`

Cada archivo debe ejecutarse una sola vez. Si hay un error, revisar el mensaje antes de volver a ejecutar; no borrar tablas sin confirmar con el equipo.

> **Estado del proyecto compartido:** las migraciones `0001` a `0008` ya se aplicaron durante el desarrollo. La `0009` es la única pendiente de aplicar antes de la demostración; endurece permisos de funciones y límites del bucket. No volver a ejecutar las anteriores.

Después de las migraciones, ejecutar `supabase/seed.sql` una vez para crear las cuentas y los datos ficticios de demostración. El seed es repetible (`on conflict do nothing`), pero no debe usarse con datos reales.

Alternativa con Supabase CLI (requiere vincular el proyecto y conocer la contraseña de la base de datos):
```powershell
supabase link --project-ref <REF_DEL_PROYECTO>
supabase db push
```

## 3. Configurar autenticación
En **Authentication → Sign In / Providers → Email**:
- Habilitar **Email**.
- Habilitar **Confirm email** (recomendado).
- Establecer la **longitud mínima de contraseña en 8** (la aplicación valida 8 caracteres con al menos una letra y un número).

En **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:5173`
- **Redirect URLs:** agregar
  - `http://localhost:5173/inicio-sesion`
  - `http://localhost:5173/restablecer-contrasena`

Al desplegar la aplicación, agregar también la URL de producción.

## 4. Obtener las claves
En **Project Settings → API**:
- **Project URL** y **anon public key** → `frontend/.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- **service_role key** → solo en el `.env` del servidor o en las credenciales de n8n. **No compartir por chat ni subir al repositorio.**

## 5. Verificar la instalación
1. En **Table Editor** deben existir las tablas: `profiles`, `nutritionists`, `patients`, `patient_nutritionist_relationships`, `invitations`, `nutritional_plans`, `plan_documents`, `documents_rag`, `food_logs`, `food_log_items`, `tickets`, `reports` y `educational_content`.
2. En **Storage** debe existir el bucket privado `plan-documents`.
3. En **Database → Extensions**, `vector` debe estar habilitada.
4. Registrar un paciente y un nutriólogo de prueba desde la aplicación; el perfil debe aparecer en `profiles` con el rol correcto.
5. Intentar asignar `role = 'admin'` desde el registro: el sistema debe crear el usuario como paciente.
6. Ejecutar `docs/testing/verificar_rls.sql` en el SQL Editor y comparar cada resultado con el esperado.
7. Ejecutar el verificador estático desde la raíz del repositorio:
   ```bash
   node docs/testing/verificar_parte2.mjs
   ```
   Debe terminar con `30/30 verificaciones pasan.` Esto valida las migraciones versionadas, no que `0009` ya esté aplicada en Supabase; para eso usar `verificar_rls.sql`.
8. Los contratos de las tablas y RPC están en `docs/architecture/contratos-api.md`; el diagrama ER está en `docs/diagrams/er-diagram.md`.

## 6. Reglas de seguridad que deben conservarse
- Las tablas de datos clínicos tienen RLS activado. No desactivarlo en producción.
- `documents_rag` no tiene políticas para clientes: solo `service_role` la usa.
- `match_documents` solo puede ejecutarse con `service_role`.
- Los administradores no tienen acceso de lectura a datos clínicos.
- Las funciones RPC no deben quedar ejecutables por `anon`; la migración `0009` revoca `PUBLIC`/`anon` y concede solo a `authenticated`/`service_role`.
- El bucket `plan-documents` es privado y limita tamaño (10 MiB) y tipo MIME (PDF, texto y Markdown).
- La contraseña de las cuentas demo está documentada en `supabase/seed.sql` como **solo para demostración**. No reutilizarla en cuentas reales y cambiarla si el repositorio se hace público.
- No versionar `.env`, `.env.local`, `key.txt`, `*.pem` ni `*.key`. La `service_role` solo va en el `.env` de la raíz o en n8n.
