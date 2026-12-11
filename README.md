# NutriCompanion (NutriRAG)

Plataforma de acompañamiento nutricional con inteligencia artificial que conecta a nutriólogos y pacientes. Proyecto final de la asignatura **Administración de Empresas de Software**.

> Estado: **MVP en desarrollo (fase 3)**. La aplicación se desarrolla por fases; ver [docs/project-plan.md](docs/project-plan.md) y la [matriz de pruebas](docs/testing/matriz-pruebas.md).

## Descripción
NutriCompanion es un asistente conversacional disponible 24/7 que:
- Consulta el plan alimenticio establecido por el nutriólogo (RAG con Supabase pgvector).
- Ayuda a registrar comidas y hábitos.
- Genera resúmenes de seguimiento para el nutriólogo.
- Detecta situaciones que requieren atención humana y crea tickets.

La inteligencia artificial es un **complemento** del nutriólogo, nunca un sustituto. No realiza diagnósticos ni modifica planes alimenticios.

## Objetivos
- Facilitar el seguimiento del plan alimenticio por parte del paciente.
- Reducir mensajes repetitivos y tiempo de preparación de consultas para el nutriólogo.
- Aplicar RAG, automatizaciones con n8n y seguridad desde el inicio.

## Funcionalidades previstas
Las funcionalidades marcadas como pendientes aún no están implementadas o no tienen pruebas completas. Los resultados reales están en la [matriz de pruebas](docs/testing/matriz-pruebas.md).

- [ ] Autenticación y roles (paciente, nutriólogo, administrador)
- [ ] Vinculación segura paciente-nutriólogo
- [ ] Dashboards de paciente y nutriólogo
- [ ] Planes alimenticios y carga de documentos
- [ ] Asistente RAG (n8n + Supabase pgvector)
- [ ] Registro alimenticio por texto (fotos y voz en fase posterior)
- [ ] Reportes automáticos
- [ ] Alertas y tickets de atención
- [ ] Bot de Telegram
- [ ] Biblioteca educativa con revisión humana (fase posterior)

## Tecnologías
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router
- **Datos y autenticación:** Supabase (PostgreSQL, Auth, Storage, pgvector, RLS)
- **Automatización e IA:** n8n, OpenAI (modelo de lenguaje y `text-embedding-3-small`), Telegram Bot API
- **Infraestructura local:** Docker Compose (n8n)
- **Control de versiones:** Git y GitHub

## Estructura del repositorio
```
frontend/   aplicación web (React + Vite)
backend/    API o funciones de servidor (fase 2)
supabase/   migraciones SQL, funciones y datos de prueba
n8n/        workflows exportados y documentación de automatización
docs/       plan, arquitectura, diagramas, pruebas y evidencias
.claude/    comandos y configuración de Claude Code
.github/    plantillas de issues y pull requests
```

## Requisitos previos
- Node.js 22.12 o superior (probado con Node 24.12.0)
- npm
- Git
- Docker Desktop (para n8n local)
- Cuenta de Supabase (proyecto propio)

## Instalación y ejecución

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local     # en Windows: copy .env.example .env.local
npm run dev                    # http://localhost:5173
```
Comandos de verificación:
```bash
npm run typecheck
npm run build
```
En Windows PowerShell, si `npm` está bloqueado por la política de ejecución, usar `npm.cmd`.

### n8n (opcional en esta fase)
```bash
cp .env.example .env           # completar N8N_ENCRYPTION_KEY
docker compose up -d           # http://localhost:5678
```
Ver [n8n/README.md](n8n/README.md) para el catálogo de workflows.

## Variables de entorno
Los archivos de ejemplo no contienen valores reales:
- [.env.example](.env.example): variables del servidor y de n8n.
- [frontend/.env.example](frontend/.env.example): variables públicas del frontend (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

Nunca subir `.env`, `.env.local` ni claves reales. La clave `service_role` de Supabase solo se usa en el servidor o en n8n.

## Base de datos
La base de datos está implementada en Supabase con migraciones versionadas en `supabase/migrations/` (0001 a 0009) y datos ficticios en `supabase/seed.sql` (un nutriólogo, cinco pacientes y una cuenta administradora de demostración).

- **Contratos de API:** [docs/architecture/contratos-api.md](docs/architecture/contratos-api.md)
- **Diagrama entidad-relación:** [docs/diagrams/er-diagram.md](docs/diagrams/er-diagram.md)
- **Revisión de RLS, permisos y secretos:** [docs/security/revision-rls-y-secretos.md](docs/security/revision-rls-y-secretos.md)
- **Configuración de Supabase:** [docs/setup-supabase.md](docs/setup-supabase.md)

Las tablas clínicas tienen RLS activo. `documents_rag` no tiene acceso de clientes y `match_documents` solo se ejecuta con `service_role`. La migración `0009` endurece permisos de funciones y límites del bucket; el equipo debe aplicarla en el proyecto compartido antes de la demostración. La contraseña de las cuentas demo está documentada en el seed como **solo para demostración** y debe cambiarse si el repositorio se hace público.

## Integrantes y responsabilidades

| Integrante | Área | Rama |
|------------|------|------|
| Integrante 1 | Frontend y UX | `feature/frontend-ui` |
| Integrante 2 | Backend, base de datos y seguridad | `feature/backend-database` |
| Integrante 3 | IA, RAG y n8n | `feature/ai-rag-n8n` |
| Integrante 4 | Integraciones, multimedia y QA | `feature/integrations-qa` |

Nombres de los integrantes: pendiente de completar por el equipo.

## Documentación
- [Plan del proyecto](docs/project-plan.md)
- [Contratos de API](docs/architecture/contratos-api.md)
- [Diagrama entidad-relación](docs/diagrams/er-diagram.md)
- [Revisión de RLS, permisos y secretos](docs/security/revision-rls-y-secretos.md)
- [Configuración de Supabase](docs/setup-supabase.md)
- [Matriz de pruebas](docs/testing/matriz-pruebas.md)
- [Guía de contribución](CONTRIBUTING.md)

## Evidencias
Pendientes. Se añadirán capturas y resultados reales de pruebas conforme se implementen las funcionalidades.

## Aviso
Proyecto académico. Utiliza datos ficticios. No debe usarse con información clínica real. No cumple por sí mismo con normativas de protección de datos o regulaciones sanitarias.
