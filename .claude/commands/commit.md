---
description: Crear un commit con Conventional Commits, solo cuando el equipo lo haya autorizado
---

Antes de crear el commit:

1. Ejecuta `git status` y `git diff --staged` (y `git diff` si no hay nada en stage).
2. Verifica que NO haya archivos sensibles en el stage: `.env`, `frontend/.env.local`, claves, tokens, datos reales de pacientes, `node_modules/`, `dist/`.
3. Si hay archivos sensibles, detente, retíralos del stage y avisa al usuario.
4. Si el stage está vacío, pregunta qué archivos incluir. No hagas `git add -A` sin revisar.
5. Redacta el mensaje con el formato `<tipo>(<área>): <descripción en imperativo>`.
   - Tipos: feat, fix, docs, style, refactor, test, chore, ci, build.
   - Áreas: frontend, backend, db, n8n, rag, telegram, docs, infra.
6. Muestra el mensaje propuesto y espera la confirmación del usuario antes de ejecutar `git commit`.

Argumentos adicionales del usuario: $ARGUMENTS

Nunca ejecutes `git push` desde este comando.
