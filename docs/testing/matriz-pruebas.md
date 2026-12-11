# Matriz de pruebas: NutriCompanion

Fecha de ejecución: 10 de diciembre de 2026.
Entorno: proyecto de Supabase compartido del equipo (migraciones 0001 a 0008 y `supabase/seed.sql` aplicados; `0009` pendiente), frontend en modo desarrollo (`npm run dev`) y build de producción sin errores de TypeScript.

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

Navegador de prueba conectado a `http://127.0.0.1:5173`, con la aplicación en modo desarrollo. El navegador de prueba tiene un ancho de ventana reducido.

| ID | Requisito | Prueba | Resultado esperado | Resultado obtenido | Resultado |
|----|-----------|--------|--------------------|--------------------|-----------|
| U-01 | RF Autenticación | Iniciar sesión como paciente demo 1 | Redirección a `/paciente` | Redirección a `/paciente`; saludo "Hola, Paciente" | PASA |
| U-02 | RF Panel del paciente | Ver panel del paciente con datos reales | Comidas de hoy, plan vigente y nutrióloga vinculada | 2 comidas de hoy; plan vigente versión 1; vinculada con "Nutrióloga Demo Ana" | PASA |
| U-03 | RF Autenticación | Cerrar sesión e iniciar como nutrióloga | Redirección a `/nutriologo` | Redirección a `/nutriologo`; saludo "Hola, Nutrióloga" | PASA |
| U-04 | RF Panel del nutriólogo | Ver panel con pacientes y registros reales | 4 pacientes vinculados; 9 registros en 7 días; 0 sin plan | 4 pacientes; 3 con registros en 7 días; 9 registros; 0 sin plan; tabla y registros recientes con datos de la base | PASA |
| U-05 | RF Panel del nutriólogo | Estado de paciente sin registros | Paciente 4 muestra "Sin registros" y 0 | "Sin registros" y 0 en la tabla | PASA |
| U-06 | RF Registro de comidas | Guardar sin alimentos | Mensaje "Agrega al menos un alimento." | Mensaje mostrado | PASA |
| U-07 | RF Registro de comidas | Agregar y quitar filas de alimentos | 2 filas al agregar; 1 al quitar | 2 filas; luego 1 fila | PASA |
| U-08 | RF Registro de comidas por texto | Registrar una colación con un alimento, cantidad, unidad y notas | "Registro guardado." y el registro aparece en el historial | Mensaje "Registro guardado."; "Manzana (1 pieza)" y notas en el historial | PASA |
| U-09 | RF Edición de registros | Editar notas de un registro y guardar | "Registro actualizado." y nota nueva visible | Mensaje "Registro actualizado."; nota "Editada U-09" visible. **No se verificó** que el formulario se llenara con los datos anteriores (la llamada se interrumpió antes de registrarlo) | PASA (parcial) |
| U-10 | RF Eliminación de registros | Eliminar un registro con confirmación | Diálogo de confirmación y el registro desaparece | Diálogo aceptado; el registro desapareció | PASA |
| U-11 | RF Validación de datos | Cantidad inválida ("abc") | Mensaje "La cantidad debe ser un número mayor que cero." | Mensaje mostrado; no se guardó | PASA |
| U-12a | RF Vinculación | Canjear un código de longitud incorrecta | "El código de invitación debe tener 64 caracteres." | Mensaje mostrado | PASA |
| U-12b | RF Vinculación | Canjear un código inexistente de 64 caracteres | "La invitación no es válida..." | Mensaje mostrado | PASA |
| U-12c | RF Vinculación | Canjear un código válido generado por la nutrióloga | "Te vinculaste con tu nutriólogo." | Mensaje mostrado. Vinculación de prueba terminada después con SQL para restaurar el estado demo | PASA |
| U-13 | RF Vinculación | Generar una invitación desde el panel y copiarla | Código de 64 caracteres; mensaje "Copiado" | Código de 64 caracteres generado. El navegador de prueba **no permite escribir en el portapapeles**; se añadió un mensaje de respaldo que sí aparece. El caso de copia exitosa **no se pudo probar** | PASA (parcial) |
| U-14a | RF Registro de cuentas | Validaciones del formulario de registro (nombre, correo, contraseña corta, consentimiento) | Mensajes de validación | Los cuatro mensajes aparecen | PASA |
| U-14b | RF Registro de cuentas | Registrar una cuenta nueva con un correo `@example.com` | Pantalla "Revisa tu correo" | **No se completó.** Auth rechaza el dominio `example.com` (`email_address_invalid`). Se mejoró el mensaje de error. Se requiere un correo real de prueba | PENDIENTE |
| U-15 | RF Recuperación de contraseña | Solicitar enlace para una cuenta demo | Pantalla "Revisa tu correo" | **No se completó.** Auth respondió 429 (límite de envíos de correo) después de varios intentos. Se mejoró el mensaje de límite | PENDIENTE |
| U-16 | RF Autenticación | Contraseña incorrecta | "Correo o contraseña incorrectos." | Mensaje mostrado | PASA |
| U-17 | RF Rutas por rol | Paciente entra a `/nutriologo` | Redirección a `/paciente` | Redirigido a `/paciente` | PASA |
| U-18 | RF Estados vacíos | Paciente sin vinculación ve el formulario de invitación | Formulario para canjear código | Formulario mostrado para el paciente 5 antes de vincularse. (Con la sesión del paciente 4 también se verificó el estado sin comidas de hoy) | PASA |
| U-19 | RF Historial | Historial vacío | "Aún no tienes registros." | Mensaje mostrado para el paciente 4 | PASA |
| U-20 | RF Diseño responsivo | Revisión en computadora, tableta y celular | Diseño adecuado en los tres tamaños | **No se completó.** El navegador de prueba no permite cambiar el tamaño de ventana. Solo se observó el ancho actual (estrecho) | PENDIENTE |

Resumen de la sesión de interfaz: 20 pruebas pasan (U-09 y U-13 son parciales), 3 quedan pendientes (U-14b, U-15 y U-20).

Capturas: se tomaron en la ejecución del navegador y no se guardaron en el repositorio.

## 3. Verificaciones de build y tipos

| ID | Prueba | Resultado |
|----|--------|-----------|
| B-01 | `npm run typecheck` y `npm run build` en `frontend/` | PASA. Sin errores de TypeScript; advertencia de tamaño de bundle (529 kB en la corrida inicial; 1,013.68 kB en la verificación de la Parte 2), no bloqueante |

## 2.1 Pruebas de las pantallas nuevas y migración 0007 (ejecutadas el 10/12)

Script de API: `docs/testing/pruebas_0007.ps1`. Resultados: `docs/testing/resultados_pruebas_0007.json`.

| ID | Requisito | Prueba | Resultado obtenido | Resultado |
|----|-----------|--------|--------------------|-----------|
| AD-01 | Panel de administración | Administrador demo consulta estadísticas agregadas | HTTP 200 con conteos (usuarios, vinculados, planes, registros 7 días, solicitudes abiertas) | PASA |
| AD-02 | Seguridad / roles | Paciente consulta estadísticas de administrador | HTTP 400, rechazado | PASA |
| AD-03 | Panel de administración | Administrador lista usuarios (nombre, rol, estado) | 8 perfiles listados | PASA |
| AD-04 | Privacidad | Administrador consulta registros de comidas individuales | 0 registros visibles (sin datos clínicos) | PASA |
| T-01 | Tickets | Paciente sin vinculación crea una solicitud | HTTP 400, rechazado | PASA |
| T-02 | Tickets | Paciente vinculado crea una solicitud | HTTP 200 (tras corregir la política RLS de inserción, migración 0008) | PASA |
| T-03 | Alertas y tickets | Nutrióloga ve solicitudes abiertas | Solicitudes visibles | PASA |
| R-01 | Reportes | Nutrióloga genera reporte de 7 días | HTTP 200 | PASA |
| R-02 | Reportes | Contenido del reporte | 4 comidas y 3 días con registros (paciente demo 1) | PASA |
| R-03 | Reportes / roles | Paciente intenta generar un reporte | HTTP 400, rechazado | PASA |
| B-01 | Biblioteca | Paciente consulta contenido educativo | Solo 2 aprobados; 0 pendientes visibles | PASA |
| B-02 | Biblioteca | Nutrióloga consulta contenido | Pendientes y aprobados visibles (3) | PASA |
| P-01 | Planes | Paciente intenta activar un plan | HTTP 400, rechazado | PASA |

Interfaz (navegador, sin errores de consola): landing con sección de planes y suscripciones; panel de administración y configuración con la cuenta administradora; panel del nutriólogo con 2 gráficas (pacientes por semana y comidas por día) y páginas de planes, alertas, reportes y biblioteca; panel del paciente con 1 gráfica (comidas por día, 7 días) y páginas de plan, solicitudes, biblioteca y configuración. Todas cargaron con datos reales. Queda pendiente probar en la interfaz las acciones de escritura de estas pantallas nuevas (crear borrador y subir documento, responder un ticket, generar un reporte desde el botón, aprobar contenido) y activar/desactivar usuarios.

**Resumen API 0007: 13 de 13 pasan** (la corrida inicial detectó la falta de política de inserción en tickets; se corrigió con la migración 0008).

## 4. Pruebas pendientes (no ejecutadas)

Estas pruebas no se han ejecutado y no se marcan como exitosas:

- **Registro de una cuenta nueva desde la interfaz (U-14b).** Auth rechaza `example.com`. Se necesita un correo real de prueba. El registro reportado por el usuario en su propia cuenta no tiene evidencia guardada aquí.
- **Recuperación de contraseña (U-15).** Auth limitó los envíos. Repetir después de la espera, con un correo real.
- **Copia exitosa de la invitación al portapapeles.** El navegador de prueba no lo permite. Probar en un navegador normal.
- **Diseño responsivo (U-20).** Requiere cambiar el tamaño de ventana.
- **Verificar los campos prellenados al editar (parte de U-09)** y **estados de carga** en la interfaz.
- **Pruebas de carga y de límites de solicitudes.**
- **Pruebas de los workflows de n8n, RAG, reportes, alertas, Telegram y registro multimodal.** Aún no existen.
- **Pruebas de la vinculación por Telegram y de las reglas de escalamiento.** Aún no existen.
- **Pruebas unitarias del frontend.** Aún no existen.

## 5. Verificación estática de base de datos y seguridad (Parte 2)

Fecha: 10 de diciembre de 2026.
Script: `docs/testing/verificar_parte2.mjs`.
Alcance: migraciones `0001` a `0009`, `supabase/seed.sql` y archivos versionados. No se ejecutó SQL contra el proyecto compartido en esta sesión.

| ID | Verificación | Resultado esperado | Resultado obtenido | Resultado |
|----|--------------|--------------------|--------------------|-----------|
| DB-01 | RLS en todas las tablas `public` | 13 de 13 con RLS | 13 de 13 | PASA |
| DB-02 | `documents_rag` sin acceso de clientes | `revoke all` y sin políticas | Cumple | PASA |
| DB-03 | `match_documents` solo para `service_role` | Revocada de `public`, `anon` y `authenticated` | Cumple | PASA |
| DB-04 | RPC sin `EXECUTE` para `PUBLIC`/`anon` | Migración `0009` con revocaciones | Cumple de forma estática | PASA (estática) |
| DB-05 | Bucket `plan-documents` con límites | 10 MiB y MIME PDF/texto/Markdown | Configurado en `0009` | PASA (estática) |
| DB-06 | Administradores sin lectura clínica | Sin políticas admin en tablas clínicas | Cumple | PASA |
| DB-07 | Seed ficticio y legible | 1 nutriólogo, 5 pacientes, sin mojibake | Cumple | PASA |
| SEC-01 | Secretos de producción en archivos versionados | Ninguno; contraseña demo intencional en `seed.sql` | Ninguno de producción | PASA |
| SEC-02 | `.env` reales o llaves privadas versionadas | Ninguno | Ninguno | PASA |
| SEC-03 | `service_role` en `frontend/` | Ninguna | Ninguna | PASA |
| DOC-01 | Contratos de API y diagrama ER | Existen; tablas y columnas coinciden | Existen; 13 tablas y 111 columnas; 30/30 comprobaciones | PASA (tipos y cardinalidad: revisión manual) |
| DB-08 | El verificador detecta regresiones | Las 9 mutaciones deben fallar | 9/9 mutaciones detectadas (grants, bucket, RLS, ER, secretos y mensajes) | PASA |

**Resumen: 30 de 30 verificaciones estáticas pasan; 9 de 9 mutaciones de regresión fueron detectadas.**

Pendiente de ejecución real antes de la demostración:

- Aplicar `supabase/migrations/0009_endurecer_permisos_funciones.sql` en el proyecto compartido.
- Repetir las pruebas de autorización de la sección 1 para confirmar que `anon` recibe 403 al invocar RPC.
- Probar una subida permitida y una rechazada por tipo/tamaño en el bucket `plan-documents`.
- Las pruebas de interfaz del formulario de comidas, la vinculación y la recuperación de contraseña siguen **pendientes** (U-14b, U-15, U-20 y las acciones de escritura de las pantallas nuevas). No se marcan como exitosas en esta matriz.
