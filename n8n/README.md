# n8n: automatizaciones de NutriCompanion

n8n es el orquestador de los flujos de inteligencia artificial. Los workflows se exportan como JSON importable y se guardan en `n8n/workflows/`.

## Estado
Carpeta inicializada. Los workflows se implementarán por fases (ver `docs/project-plan.md`). Ningún workflow está implementado todavía.

## Ejecución local
```bash
cp .env.example .env        # completar N8N_ENCRYPTION_KEY y demás variables
docker compose up -d
```
Abrir http://localhost:5678 y crear la cuenta de propietario local de n8n.

## Convenciones
- Un archivo JSON por workflow, nombrado `WF0X-nombre-descriptivo.json` (por ejemplo, `WF01-ingesta-documentos-rag.json`).
- Las credenciales se referencian por nombre; nunca incluir claves en los JSON exportados.
- Cada workflow debe documentar en este README: propósito, nodos, entradas, salidas y credenciales necesarias.
- Todo webhook debe validar un secreto compartido (cabecera `X-Webhook-Secret`) y rechazar solicitudes sin él.
- Incluir manejo de errores, reintentos con límite e idempotencia en escrituras a la base de datos.

## Catálogo de workflows (planeado)

| ID | Workflow | Fase | Estado |
|----|----------|------|--------|
| WF01 | Ingesta de documentos RAG | 4 | Pendiente |
| WF02 | Asistente conversacional nutricional | 4 | Pendiente |
| WF03 | Registro multimodal de comidas | 5 | Pendiente |
| WF04 | Alertas y escalamiento | 4 | Pendiente |
| WF05 | Reportes de seguimiento | 4 | Pendiente |
| WF06 | Bot de Telegram | 4 | Pendiente |
| WF07 | Investigación nutricional | 5 | Pendiente |
| WF08 | Trazabilidad y evaluación | 5 | Pendiente |
