# Plan del proyecto: NutriCompanion

Documento vivo. Describe lo implementado y lo planeado; el estado de cada elemento se indica explícitamente. Las fechas son metas del equipo, no resultados.

## 1. Objetivo
Desarrollar una plataforma web de acompañamiento nutricional que use IA, RAG (Recuperación Aumentada por Generación) y automatizaciones en n8n para facilitar la comunicación y el seguimiento entre nutriólogos y pacientes, como complemento del profesional y nunca como sustituto.

## 2. Alcance

### 2.1 Alcance de la entrega del viernes 11 de diciembre de 2026
Lo que el equipo se compromete a entregar con evidencia real:
- Repositorio en GitHub con código, migraciones SQL, documentación y README.
- Autenticación, registro, recuperación de contraseña y rutas protegidas por rol.
- Base de datos en Supabase con RLS y datos ficticios de prueba (un nutriólogo y cinco pacientes).
- Paneles del paciente y del nutriólogo con datos reales de la base.
- Vinculación paciente y nutriólogo mediante invitación.
- Registro de comidas por texto con historial, edición y eliminación.
- Documento PDF universitario con diagramas UML, entidad-relación y de arquitectura.
- Matriz de pruebas con solo los resultados ejecutados.
- Video demostrativo de máximo cinco minutos.

### 2.2 Alcance del MVP completo (después de la entrega del viernes, si el equipo lo decide)
- Asistente RAG con n8n (Workflows 01 y 02) y Supabase pgvector.
- Reportes automáticos (Workflow 05) con exportación a PDF.
- Alertas y tickets con tres niveles de atención (Workflow 04).
- Bot de Telegram con vinculación por código temporal de un solo uso (Workflow 06).
- Trazabilidad y evaluación de agentes (Workflow 08).

Si estas funciones no están listas el viernes, se presentarán como **modo simulado claramente identificado** o como pendientes, nunca como funciones terminadas.

### 2.3 Después del MVP
- Registro de alimentos por fotografía (Workflow 03, visión).
- Registro mediante notas de voz.
- Investigación automatizada y biblioteca educativa con revisión del nutriólogo (Workflow 07).
- Evaluación con HandIt, si hay acceso; si no, registro local de auditoría.

### 2.4 Excluido o futuro
- Pagos y suscripciones reales. La gestión de suscripciones será demostrativa y claramente identificada.
- Aplicación móvil nativa, WhatsApp Business, wearables.
- Avatares de HeyGen, podcasts y llamadas con agentes de voz (opcionales, sin comprometer el MVP).
- Despliegue en producción.

### 2.5 Usuarios
Pacientes, nutriólogos y administradores. Toda la información es ficticia durante la demostración.

## 3. Metodología
Kanban adaptado al equipo, con ramas por área, pull requests revisados por otro integrante y trabajo por fases:

1. Planeación y arquitectura
2. Infraestructura
3. Funcionalidades principales
4. Inteligencia artificial
5. Funcionalidades complementarias
6. Pruebas y entrega

Columnas del tablero en GitHub Projects: **Backlog → En progreso → En revisión → Hecho**. Cada actividad es un issue con la plantilla de `.github/ISSUE_TEMPLATE/`.

El desarrollo asistido por Claude Code sigue el enfoque Plan-Act: planear, revisar, implementar, probar y documentar.

## 4. Cronograma

### 4.1 Diagrama de Gantt
```mermaid
gantt
    title Cronograma de entrega (viernes 11 de diciembre de 2026)
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    section Planeación
    Análisis y plan de proyecto           :done, p1, 2026-12-09, 1d
    Arquitectura y contratos de API       :p2, 2026-12-10, 1d
    section Infraestructura
    Repositorio, frontend y n8n           :done, i1, 2026-12-09, 1d
    Supabase migraciones y RLS            :done, i2, 2026-12-09, 1d
    Autenticación y rutas por rol         :done, i3, 2026-12-09, 1d
    section Funcionalidades del viernes
    Datos ficticios (seed)                :f1, 2026-12-10, 1d
    Paneles con datos reales              :f2, 2026-12-10, 2d
    Registro de comidas por texto         :f3, 2026-12-10, 2d
    Vinculación por invitación en la UI   :f4, 2026-12-10, 2d
    section Documentación y entrega
    Diagramas UML, ER y de arquitectura   :d1, 2026-12-10, 2d
    Documento PDF universitario           :d2, 2026-12-10, 2d
    README y matriz de pruebas            :d3, 2026-12-10, 2d
    Video demostrativo y envío final      :e1, 2026-12-11, 1d
```

### 4.2 Actividades, responsables y estado

| Actividad | Responsable | Fecha meta | Estado |
|-----------|-------------|-----------|--------|
| Análisis, plan y alcance | Equipo | 09/12 | Completado |
| Repositorio, frontend y n8n con Docker Compose | Equipo | 09/12 | Completado |
| Migraciones 0001 a 0008 y RLS en Supabase | Integrante B | 09/12 | Completado (aplicadas en el proyecto compartido); `0009` pendiente |
| Autenticación, registro y rutas por rol | Integrante A | 09/12 | Completado (probado por el usuario; falta evidencia en `docs/testing/`) |
| Contratos de API y arquitectura | Equipo | 10/12 | Contratos completados en `docs/architecture/contratos-api.md`; diagrama de arquitectura pendiente |
| Datos ficticios en `supabase/seed.sql` | Integrante B | 10/12 | Completado; seed revisado y sin codificación rota |
| Paneles del paciente y del nutriólogo con datos reales | Integrante A | 11/12 | Implementado; pruebas de interfaz con pendientes (ver matriz) |
| Registro de comidas por texto | Integrantes A y B | 11/12 | Implementado; pruebas de interfaz con pendientes (ver matriz) |
| Vinculación por invitación en la interfaz | Integrantes A y B | 11/12 | Implementado; pruebas de interfaz con pendientes (ver matriz) |
| Diagramas UML, entidad-relación y de arquitectura | Equipo | 11/12 | En curso; diagrama entidad-relación listo en `docs/diagrams/`; UML y arquitectura pendientes |
| Documento PDF universitario | Equipo | 11/12 | Pendiente. Sin datos inventados |
| README y matriz de pruebas con resultados reales | Equipo | 11/12 | Pendiente |
| Video demostrativo (máximo 5 minutos) | Equipo | 11/12 | Pendiente |
| Workflows de n8n (RAG, reportes, alertas, Telegram) | Integrante C | Después de la entrega | Pendiente |

### 4.3 Hitos
- **10/12:** contratos de API aprobados y datos ficticios listos.
- **11/12, mediodía:** funcionalidades del viernes probadas y documentación completa.
- **11/12, antes de la hora límite:** video grabado, etiqueta `v1.0-final` creada en el commit final y envío con el hash del commit.

## 5. Organización del equipo

La guía del curso contempla cuatro integrantes. El reparto de trabajo actual se organiza en tres áreas para los tres integrantes que colaboran directamente. El rol del cuarto integrante se define por el equipo.

| Integrante | Área | Rama | Responsabilidades principales |
|------------|------|------|-------------------------------|
| Integrante A | Frontend y experiencia de usuario | `feature/frontend-ui` | Paneles, formularios, registro de comidas, gráficas, diseño responsivo y pruebas de interfaz |
| Integrante B | Backend, base de datos y seguridad | `feature/backend-database` | Supabase, migraciones, RLS, datos ficticios, funciones de servidor y pruebas de autorización |
| Integrante C | IA, RAG, n8n e integraciones | `feature/ai-rag-n8n` | Workflows de n8n, embeddings, asistente, reportes, alertas y Telegram |
| Cuarto integrante (por definir) | Coordinación, documentación y QA | Por definir | Documento PDF, diagramas, matriz de pruebas, video y configuración del envío |

Nombres y roles finales: pendientes de confirmar por el equipo. Se completan en el README.

## 6. Entregables
- Repositorio de GitHub con código fuente, migraciones, workflows JSON y documentación.
- Documento PDF universitario: plan, descripción detallada del software, recursos, diagramas UML, conclusiones y anexos.
- Diagramas: casos de uso, clases, secuencia, actividades, despliegue, entidad-relación, arquitectura y workflows de n8n.
- Matriz de pruebas con resultados obtenidos reales.
- Video demostrativo de máximo cinco minutos.
- Etiqueta `v1.0-final` y hash del commit final.

## 7. Riesgos

| Riesgo | Probabilidad | Impacto | Estrategia de respuesta |
|--------|--------------|---------|-------------------------|
| **Plazo muy corto:** la entrega es el viernes 11/12 y el MVP completo no cabe en ese tiempo | Alta | Alto | Entregar el alcance de la sección 2.1 y presentar el resto como pendiente o en modo simulado identificado. Decidir el alcance final antes del mediodía del 10/12 |
| Retraso en una actividad | Alta | Medio | Reordenar prioridades y dejar opcionales fuera |
| Falta de disponibilidad de un integrante | Media | Alto | Redistribuir responsabilidades; documentar cada tarea en su issue |
| Servicios externos sin credenciales (OpenAI, Telegram, SerpAPI, HandIt) | Alta | Medio | Modo simulado claramente identificado, pruebas locales y documentación de la configuración pendiente |
| Filtración de credenciales | Baja | Alto | Variables de entorno, `.gitignore`, revisión en PR y revocación inmediata si ocurre |
| Respuestas incorrectas de la IA en temas de salud | Media | Alto | Reglas deterministas de escalamiento, instrucciones de no diagnóstico y revisión humana |
| Historial reescrito con push forzado (10/12) | Ocurrió | Medio | Cada integrante sincroniza su copia con `git reset --hard origin/<rama>`; hashes actualizados en la bitácora |
| Pull request #1 fusionado en `main` y no en `develop` | Ocurrió | Bajo | Recomendar que los siguientes cambios entren a `develop` primero |

## 8. Seguimiento
- Tablero en GitHub Projects con columnas Backlog, En progreso, En revisión y Hecho. **Pendiente de crear.**
- Un issue por actividad con la plantilla de `.github/ISSUE_TEMPLATE/`.
- Pull requests revisados por un integrante distinto al autor.
- Bitácora local del equipo (`BITACORA_PROYECTO.md`, fuera de Git) y registro de avances en `Requerimientos/Equipo/PROMPT_EQUIPO.md`.
- Reunión de seguimiento del equipo: pendiente de definir horario.

## 9. Estado por fase

| Fase | Descripción | Estado |
|------|-------------|--------|
| 1 | Planeación y arquitectura | En curso. Contratos de API listos en `docs/architecture/contratos-api.md`; falta diagrama de arquitectura |
| 2 | Infraestructura | Completada en su mayoría. Pendiente backend y workflows de n8n exportados |
| 3 | Funcionalidades principales | En curso. Autenticación, paneles, seed, registro de comidas y vinculación implementados; pruebas de interfaz y revisiones pendientes |
| 4 | Inteligencia artificial | Pendiente |
| 5 | Funcionalidades complementarias | Pendiente |
| 6 | Pruebas y entrega | Pendiente |

## 10. Pendientes de la documentación universitaria
- Portada con nombre del grupo, integrantes y fecha de entrega (dato del equipo).
- Recursos humanos, tecnológicos, financieros y de tiempo con datos reales del equipo. No se incluyen costos ni horas inventados.
- Síntesis de entrevistas o investigación: pendiente de que el equipo proporcione los resultados. No se incluyen hallazgos inventados.
- Diagramas UML: pendientes de generar a partir del código real.
