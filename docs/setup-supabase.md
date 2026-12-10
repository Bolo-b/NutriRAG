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

Cada archivo debe ejecutarse una sola vez. Si hay un error, revisar el mensaje antes de volver a ejecutar; no borrar tablas sin confirmar con el equipo.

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
1. En **Table Editor** deben existir las tablas: `profiles`, `nutritionists`, `patients`, `patient_nutritionist_relationships`, `invitations`, `nutritional_plans`, `plan_documents`, `documents_rag`, `food_logs` y `food_log_items`.
2. En **Database → Extensions**, `vector` debe estar habilitada.
3. Registrar un paciente y un nutriólogo de prueba desde la aplicación; el perfil debe aparecer en `profiles` con el rol correcto.
4. Intentar asignar `role = 'admin'` desde el registro: el sistema debe crear el usuario como paciente.

## 6. Reglas de seguridad que deben conservarse
- Las tablas de datos clínicos tienen RLS activado. No desactivarlo en producción.
- `documents_rag` no tiene políticas para clientes: solo `service_role` la usa.
- `match_documents` solo puede ejecutarse con `service_role`.
- Los administradores no tienen acceso de lectura a datos clínicos.
