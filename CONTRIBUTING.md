# Guía de contribución

## Ramas
- `main`: versiones estables. Solo se actualiza desde `develop` mediante pull request revisado.
- `develop`: rama de integración. Todas las funcionalidades se integran aquí.
- `feature/<area>-<tema>`: una rama por funcionalidad o tarea.
  - `feature/frontend-ui`
  - `feature/backend-database`
  - `feature/ai-rag-n8n`
  - `feature/integrations-qa`

Crear una rama de funcionalidad desde `develop`:

```bash
git checkout develop
git pull
git checkout -b feature/frontend-ui-login
```

## Commits
Usar [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/):

```
<tipo>(<área>): <descripción breve en imperativo>
```

Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `build`.

Áreas sugeridas: `frontend`, `backend`, `db`, `n8n`, `rag`, `telegram`, `docs`, `infra`.

Ejemplos:
- `feat(frontend): agregar pantalla de inicio de sesión`
- `feat(db): crear tabla nutritional_plans con RLS`
- `docs(docs): actualizar diagrama entidad-relación`

Reglas:
- Un commit = un cambio lógico.
- Nunca subir `.env`, claves, tokens ni datos reales de pacientes.
- Los commits deben reflejar el trabajo real de quien los hace.

## Pull requests
1. Subir la rama de funcionalidad y abrir un PR hacia `develop`.
2. Completar la plantilla de PR (descripción, pruebas ejecutadas, capturas si aplica).
3. Al menos **un integrante distinto** del autor revisa el PR antes de integrarlo.
4. Verificar que `npm run build` y `npm run typecheck` pasan en `frontend/`.
5. Integrar con "Squash and merge" o "Rebase and merge" según acuerde el equipo.

Para cambios de `develop` a `main`, el equipo revisa en conjunto y se etiqueta la versión (por ejemplo, `v1.0-final`).

## Issues
Cada actividad se registra como issue usando las plantillas de `.github/ISSUE_TEMPLATE/`. Los issues se siguen en GitHub Projects con las columnas: **Backlog → En progreso → En revisión → Hecho**.

## Variables de entorno
- Copiar `.env.example` a `.env` (raíz) y `frontend/.env.example` a `frontend/.env.local`.
- Cada integrante usa sus propias credenciales de desarrollo.
- Ante una filtración accidental de una clave: revocarla de inmediato en el proveedor y avisar al equipo.

## Claude Code
Los comandos compartidos están en `.claude/commands/` (`/commit`, `/create-pr`). Ejecutar acciones de Git solo cuando el equipo lo autorice.
