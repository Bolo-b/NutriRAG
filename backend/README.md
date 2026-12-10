# Backend de NutriCompanion

Carpeta reservada para la API o las funciones de servidor (fase 2, integrante 2).

Responsabilidades previstas:
- Validación de datos en el servidor y de sesiones JWT de Supabase.
- Gestión de pacientes, planes y vinculaciones con control de roles.
- Puente seguro hacia n8n (las solicitudes entre backend y n8n van autenticadas).
- Uso de la clave `service_role` únicamente aquí, nunca en `frontend/`.

Las pruebas de autorización se ubicarán en `backend/tests/`.
