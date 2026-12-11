# Matriz de pruebas: NutriCompanion

Fecha de ejecución: 10 de diciembre de 2026.
Entorno: proyecto de Supabase compartido del equipo (migraciones 0001 a 0005 y `supabase/seed.sql` aplicados), frontend en modo desarrollo (`npm run dev`) y build de producción sin errores de TypeScript.

Esta matriz solo incluye pruebas **ejecutadas**. Las pruebas no ejecutadas aparecen en la sección 4 como pendientes. Ningún resultado se marcó como exitoso sin haberse ejecutado.

Datos de prueba: cuentas ficticias de `supabase/seed.sql`. Nutrióloga demo y pacientes 1 a 5. Paciente 5 sin vinculación.

## 1. Pruebas de API y seguridad (ejecutadas)

Script: `docs/testing/pruebas_autorizacion.ps1`. Resultados completos: `docs/testing/resultados_pruebas_api.json`.
Cada prueba inicia sesión con la cuenta correspondiente y consulta la API REST o las funciones RPC de Supabase con el token de esa cuenta.

| ID | Requisito | Descripción | Resultado esperado | Resultado obtenido | Resultado |
|----|-----------|-------------|--------------------|--------------------|-----------|
| A-01 | RF Autenticación | Inicio de sesión de la nutrióloga y de los pacientes 1, 2 y 5 | Token válido | Token obtenido en las cuatro cuentas | PASA |
| S-01 | RF Registro de comidas / RLS | Paciente 1 consulta sus registros | 4 registros, ninguno ajeno | 4 registros, 0 ajenos (HTTP 200) | PASA |
| S-02 | RF Aislamiento de datos | Paciente 1 pide registros del paciente 2 por ID | Lista vacía | 0 registros (HTTP 200) | PASA |
| S-03 | RF Aislamiento de datos | Paciente 1 consulta el perfil del paciente 2 | Lista vacía | 0 perfiles (HTTP 200) | PASA |
| S-04 | RF Planes | Paciente 1 consulta el plan del paciente 2 | Lista vacía | 0 planes (HTTP 200) | PASA |
| S-05 | RF Documentos / RAG | Paciente consulta `documents_rag` directamente | Acceso denegado | HTTP 403, permiso denegado a la tabla | PASA |
| S-06 | RF Asistente RAG | Paciente ejecuta `match_documents` | Acceso denegado (solo `service_role`) | HTTP 403, permiso denegado a la función | PASA |
| S-07 | RF Asistente RAG | Cliente anónimo ejecuta `match_documents` | Acceso denegado | HTTP 401, permiso denegado a la función | PASA |
| S-08 | RF Vinculación | Paciente intenta crear una invitación | Solo nutriólogos | HTTP 400, "Solo los nutriólogos pueden crear invitaciones" | PASA |
| S-09 | RF Roles / seguridad | Paciente intenta cambiar su propio rol a administrador | Rechazado; el rol sigue siendo `patient` | HTTP 400; rol actual: `patient` | PASA |
| S-10 | RF Aislamiento de datos | Paciente 1 intenta modificar el perfil del paciente 2 | Sin cambios | Nombre sin cambios | PASA |
| S-11 | RF Panel del nutriólogo | Nutrióloga consulta registros de comidas | 9 registros de los pacientes 1 a 4; ninguno del paciente 5 | 9 registros; 0 del paciente 5 (HTTP 200) | PASA |
| S-12 | RF Aislamiento de datos | Nutrióloga consulta el perfil del paciente 5 (no vinculado) | Lista vacía | 0 perfiles (HTTP 200) | PASA |
| S-13 | RF Planes | Nutrióloga consulta planes | 4 planes de sus pacientes | 4 planes (HTTP 200) | PASA |
| S-14 | RF Vinculación | Nutrióloga genera una invitación | Código de 64 caracteres | HTTP 200; longitud 64 | PASA |
| S-15 | RF Vinculación | Paciente 5 canjea la invitación | Vinculación creada | HTTP 200 | PASA |
| S-16 | RF Vinculación | Paciente 5 vuelve a canjear el mismo código | Rechazado (un solo uso) | HTTP 400, "ya fue usada o venció" | PASA |
| S-17 | RF Vinculación | Paciente 5 termina la vinculación de prueba | Vinculación terminada (restaura el estado demo) | HTTP 200 | PASA |
| F-01 | RF Registro de comidas por texto | Paciente 1 registra una comida | Se crea el registro | HTTP 200; id devuelto | PASA |
| F-02 | RF Registro de comidas / idempotencia | Reenvío con el mismo `client_request_id` | Mismo id, sin duplicado | HTTP 200; mismo id | PASA |
| F-03 | RF Validación de datos | Registro con alimento sin nombre | Rechazado | HTTP 400, violación de restricción `food_name` | PASA |
| F-04 | RF Registro de comidas / seguridad | Registro sin sesión | Rechazado | HTTP 400, "Debes iniciar sesión" | PASA |
| F-05 | RF Edición y eliminación de registros | Paciente elimina su registro de prueba | Registro eliminado | HTTP 200; sin registros restantes | PASA |
| F-06 | RF Historial | Conteo final de registros del paciente 1 | 4 registros (estado demo) | 4 registros | PASA |

**Resumen API: 24 de 24 pruebas pasan.**

Nota sobre la ejecución: la primera corrida del script tuvo un error de la herramienta (un nombre de función en PowerShell chocaba con un alias del sistema). Ese error se corrigió y el script se volvió a ejecutar completo. Solo se reportan resultados de la corrida completa.

## 2. Pruebas de interfaz (ejecutadas en navegador)

Navegador de prueba conectado a `http://127.0.0.1:5173`.

| ID | Requisito | Prueba | Resultado esperado | Resultado obtenido | Resultado |
|----|-----------|--------|--------------------|--------------------|-----------|
| U-01 | RF Autenticación | Iniciar sesión como paciente demo 1 | Redirección a `/paciente` | Redirección a `/paciente`; saludo "Hola, Paciente" | PASA |
| U-02 | RF Panel del paciente | Ver panel del paciente con datos reales | Comidas de hoy, plan vigente y nutrióloga vinculada | 2 comidas de hoy; plan "Plan de alimentación equilibrado (demo)" versión 1; vinculada con "Nutrióloga Demo Ana" | PASA |
| U-03 | RF Autenticación | Cerrar sesión e iniciar como nutrióloga | Redirección a `/nutriologo` | Redirección a `/nutriologo`; saludo "Hola, Nutrióloga" | PASA |
| U-04 | RF Panel del nutriólogo | Ver panel con pacientes y registros reales | 4 pacientes vinculados; 9 registros en 7 días; 0 sin plan | 4 pacientes; 3 con registros en 7 días; 9 registros; 0 sin plan; tabla y registros recientes con datos de la base | PASA |
| U-05 | RF Panel del nutriólogo | Estado de paciente sin registros | Paciente 4 muestra "Sin registros" y 0 | "Sin registros" y 0 en la tabla | PASA |

Capturas: se tomaron en la ejecución del navegador. No se guardaron en el repositorio; se pueden regenerar ejecutando los mismos pasos.

## 3. Verificaciones de build y tipos

| ID | Prueba | Resultado |
|----|--------|-----------|
| B-01 | `npm run typecheck` y `npm run build` en `frontend/` | PASA. Sin errores de TypeScript; advertencia de tamaño de bundle (529 kB), no bloqueante |

## 4. Pruebas pendientes (no ejecutadas)

Estas pruebas no se han ejecutado y no se marcan como exitosas:

- **Formulario de registro de comidas en la interfaz** (agregar alimentos, validaciones de la pantalla, confirmación de guardado). La lógica se probó por API (F-01 a F-05), pero no el formulario.
- **Eliminar un registro desde la interfaz** (botón y confirmación del navegador).
- **Canjear una invitación desde la interfaz** (campo de código y mensajes de error).
- **Generar una invitación desde la interfaz** (botón y copia del código).
- **Recuperación de contraseña** (envío de correo y restablecimiento). Requiere acceso al correo del usuario.
- **Registro de una cuenta nueva desde la interfaz** (reportado por el usuario como probado; falta guardar la evidencia aquí).
- **Pruebas de carga y de límites de solicitudes.**
- **Pruebas de los workflows de n8n, RAG, reportes, alertas, Telegram y registro multimodal.** Aún no existen.
- **Pruebas de la vinculación por Telegram y de las reglas de escalamiento.** Aún no existen.
- **Pruebas unitarias del frontend.** Aún no existen.
