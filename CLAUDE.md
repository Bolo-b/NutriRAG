# CLAUDE.md: instrucciones del proyecto NutriCompanion

Estas instrucciones son para Claude Code y otros agentes de programación que trabajen en este repositorio.

## Contexto
- Proyecto final de la asignatura Administración de Empresas de Software (equipo de 4 integrantes).
- NutriCompanion es una plataforma de acompañamiento nutricional con IA (RAG), modelo B2B2C.
- La IA es un complemento del nutriólogo, nunca un sustituto.
- Interfaz, mensajes y documentación en **español**.

## Stack
- Frontend: React + TypeScript + Vite + Tailwind CSS + React Router (carpeta `frontend/`).
- Backend: Node.js (carpeta `backend/`, fase 2).
- Datos: Supabase (PostgreSQL + Auth + Storage + pgvector + RLS). Migraciones en `supabase/migrations/`.
- Automatización e IA: n8n (workflows JSON en `n8n/workflows/`), Docker Compose para ejecución local.
- No introducir tecnologías duplicadas (por ejemplo, Pinecone junto con pgvector) sin justificación documentada.

## Estructura
```
frontend/   aplicación web (src/components, pages, features, hooks, services, types, utils)
backend/    API o funciones de servidor
supabase/   migraciones SQL, funciones y seed.sql
n8n/        workflows exportados (JSON) y README de n8n
docs/       arquitectura, diagramas, requisitos, pruebas, evidencias y plan del proyecto
.claude/    comandos, hooks y configuración de Claude Code
.github/    plantillas de issues y pull requests
```

## Comandos
- Frontend: `cd frontend && npm.cmd install` (Windows) o `npm install`; luego `npm run dev`, `npm run build`, `npm run typecheck`.
- n8n local: `docker compose up -d`.

## Reglas obligatorias
1. **Seguridad**
   - Nunca escribir claves reales, tokens ni contraseñas en el código, la documentación o los workflows exportados. Usar variables de entorno o credenciales de n8n.
   - La clave `service_role` de Supabase y las claves de API solo existen en el servidor o en n8n. Jamás en `frontend/`.
   - Los webhooks de n8n deben autenticarse; no exponerlos directamente al navegador.
   - La autorización se valida en el servidor y en RLS, nunca solo en el frontend ni en el modelo de IA.
2. **Datos**
   - Usar solo datos ficticios o anonimizados. No usar información clínica real.
   - Las métricas de los dashboards se calculan con registros reales de la base de datos; no usar valores estáticos ni aleatorios para simular funcionalidades terminadas.
3. **IA y salud**
   - No diagnosticar, no prescribir, no modificar planes alimenticios desde la IA, no recomendar restricciones extremas.
   - Las fotos no se usan para afirmar cantidades o valores nutricionales exactos; el paciente confirma antes de guardar.
   - Las reglas críticas de seguridad (síntomas graves, escalamiento) deben ser deterministas, no dependientes solo del modelo.
4. **Documentación**
   - Documentar solo lo que realmente está implementado. Marcar como pendiente lo que no lo esté.
   - No inventar entrevistas, resultados, métricas, costos ni evidencias.
   - No marcar pruebas como exitosas si no fueron ejecutadas.
5. **Git**
   - Ramas: `main` (estable), `develop` (integración), `feature/<area>-<tema>` (funcionalidades).
   - Commits con Conventional Commits en español o inglés (ver `CONTRIBUTING.md`).
   - No hacer commits, push, pull requests ni despliegues sin autorización explícita del equipo.
   - No generar commits falsos ni atribuir trabajo a integrantes que no lo realizaron.
6. **Calidad**
   - Mantener el build (`npm run build`) y el typecheck sin errores antes de proponer cambios.
   - Seguir la estructura y convenciones existentes; no añadir dependencias sin necesidad.
   - Comentarios solo cuando el código no sea evidente.

## Flujo de trabajo: Plan-Act
1. **Planear**: describir el cambio, archivos afectados y riesgos.
2. **Revisar**: confirmar con el equipo si el cambio afecta contratos de API, esquema de datos o seguridad.
3. **Implementar**: cambios pequeños y enfocados en una sola rama.
4. **Probar**: ejecutar build, typecheck y pruebas disponibles; reportar resultados reales.
5. **Documentar**: actualizar README, docs o workflows documentados si corresponde.

## Áreas del equipo
- Integrante 1: frontend y UX (`feature/frontend-ui`).
- Integrante 2: backend, base de datos y seguridad (`feature/backend-database`).
- Integrante 3: IA, RAG y n8n (`feature/ai-rag-n8n`).
- Integrante 4: integraciones, multimedia y QA (`feature/integrations-qa`).
