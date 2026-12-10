# Plan del proyecto: NutriCompanion

Documento vivo. Solo describe lo que está implementado o lo que está planeado; el estado de cada elemento se indica explícitamente.

## 1. Objetivo
Desarrollar una plataforma web de acompañamiento nutricional que use IA, RAG (Recuperación Aumentada por Generación) y automatizaciones en n8n para facilitar la comunicación y el seguimiento entre nutriólogos y pacientes, como complemento del profesional y nunca como sustituto.

## 2. Alcance

### Incluido en el MVP
- Autenticación y roles (paciente, nutriólogo, administrador) con Supabase Auth.
- Gestión de pacientes y vinculación segura mediante invitación.
- Dashboards de paciente y nutriólogo con métricas calculadas desde la base de datos.
- Creación y carga de planes alimenticios (documentos PDF o texto).
- Asistente RAG con n8n y Supabase pgvector.
- Registro alimenticio por texto, con historial, edición y eliminación.
- Reportes automáticos periódicos con n8n.
- Sistema de alertas y tickets con tres niveles de atención.
- Integración con Telegram mediante vinculación con código temporal de un solo uso.
- Seguridad: RLS, validación de webhooks y validación de archivos.
- Documentación técnica y pruebas con evidencias reales.

### Después del MVP
- Registro de alimentos por fotografía.
- Registro mediante notas de voz.
- Investigación automatizada y biblioteca educativa con revisión del nutriólogo.
- Evaluación y trazabilidad de agentes (HandIt, o registro local de auditoría si HandIt no está disponible).

### Excluido o futuro
- Pagos y suscripciones reales (la gestión de suscripciones será demostrativa y claramente identificada).
- Aplicación móvil nativa, WhatsApp Business, wearables.
- Avatares de HeyGen, podcasts, llamadas con agentes de voz (opcionales, sin comprometer el MVP).
- Despliegue en producción.

### Usuarios
Pacientes, nutriólogos y administradores. La información es ficticia durante toda la demostración.

## 3. Metodología
Kanban adaptado a un equipo de cuatro integrantes, con ramas por área, pull requests revisados y trabajo por fases:

1. Planeación y arquitectura
2. Infraestructura
3. Funcionalidades principales
4. Inteligencia artificial
5. Funcionalidades complementarias
6. Pruebas y entrega

El flujo de trabajo asistido por Claude Code sigue el enfoque Plan-Act: planear, revisar, implementar, probar y documentar.

## 4. Estado por fase

| Fase | Descripción | Estado |
|------|-------------|--------|
| 1 | Planeación y arquitectura | En curso (base del repositorio creada) |
| 2 | Infraestructura (frontend, Supabase, n8n, variables) | Parcial: frontend base y n8n con Docker Compose. Pendiente Supabase |
| 3 | Funcionalidades principales | Pendiente |
| 4 | Inteligencia artificial | Pendiente |
| 5 | Funcionalidades complementarias | Pendiente |
| 6 | Pruebas y entrega | Pendiente |

### Fase 2: infraestructura actual
- [x] Repositorio con estructura de carpetas.
- [x] Frontend Vite + React + TypeScript + Tailwind; build verificado.
- [x] `docker-compose.yml` para n8n.
- [x] Plantillas de `.env.example`.
- [ ] Proyecto de Supabase creado y migración inicial.
- [ ] Backend inicializado.
- [ ] Workflows de n8n exportados.

## 5. Organización del equipo

| Integrante | Área | Rama | Responsabilidades principales |
|------------|------|------|-------------------------------|
| Integrante 1 | Frontend y UX | `feature/frontend-ui` | Diseño, landing, autenticación, dashboards, chat, gráficas, pruebas de interfaz |
| Integrante 2 | Backend, base de datos y seguridad | `feature/backend-database` | Supabase, migraciones, RLS, roles, API, Storage, webhooks, pruebas de autorización |
| Integrante 3 | IA, RAG y n8n | `feature/ai-rag-n8n` | Workflows, embeddings, pgvector, agente, memoria, reportes, exportación |
| Integrante 4 | Integraciones, multimedia y QA | `feature/integrations-qa` | Telegram, notificaciones, tickets, HandIt, investigación, despliegue, pruebas de integración |

Los nombres de los integrantes se completan en el README.

## 6. Entregables
- Repositorio de GitHub con código fuente, migraciones, workflows JSON y documentación.
- Documento PDF de documentación universitaria (plan, descripción, recursos, diagramas UML).
- Diagramas: casos de uso, clases, secuencia, actividades, despliegue, entidad-relación, arquitectura y workflows de n8n.
- Matriz de pruebas con resultados obtenidos reales.
- Video demostrativo de máximo cinco minutos.
- Etiqueta `v1.0-final` y hash del commit final.

## 7. Riesgos

| Riesgo | Impacto | Estrategia de respuesta |
|--------|---------|-------------------------|
| Retraso en una actividad | Afecta el cronograma y la entrega del viernes | Priorizar el MVP, reasignar tareas y dejar opcionales fuera |
| Falta de disponibilidad de un integrante | Concentración de trabajo | Redistribuir responsabilidades y mantener issues documentados |
| Problemas con servicios externos (credenciales, cuotas, Telegram, HandIt) | Interrupción de integraciones | Modo simulado claramente identificado, pruebas locales y documentación de la configuración pendiente |
| Filtración de credenciales | Riesgo de seguridad | Variables de entorno, `.gitignore`, revisión en PR y revocación inmediata si ocurre |
| Respuestas incorrectas de la IA en temas de salud | Riesgo para el paciente | Reglas deterministas de escalamiento, instrucciones de no diagnóstico y revisión humana |

## 8. Seguimiento
- GitHub Projects con columnas Backlog, En progreso, En revisión y Hecho.
- Un issue por actividad usando las plantillas de `.github/ISSUE_TEMPLATE/`.
- Pull requests revisados por un integrante distinto al autor.
- Reunión de seguimiento del equipo: pendiente de definir.

## 9. Pendientes de la documentación universitaria
- Portada con nombre del grupo, integrantes y fecha de entrega (dato del equipo).
- Cronograma y diagrama de Gantt con fechas reales del equipo.
- Recursos financieros y de tiempo con datos reales del equipo.
- Síntesis de entrevistas o investigación: pendiente de que el equipo proporcione los resultados. No se incluyen hallazgos inventados.
