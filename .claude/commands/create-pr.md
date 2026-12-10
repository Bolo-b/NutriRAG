---
description: Preparar un pull request hacia develop, solo cuando el equipo lo haya autorizado
---

Antes de crear el pull request:

1. Confirma la rama actual con `git branch --show-current`. Si es `main` o `develop`, detente y avisa: los cambios deben salir de una rama `feature/<area>-<tema>`.
2. Ejecuta, dentro de `frontend/`, `npm run typecheck` y `npm run build`. Reporta el resultado real; si falla, no sigas.
3. Revisa `git log develop..HEAD` y `git diff develop...HEAD` para entender el alcance.
4. Verifica que no haya secretos ni datos reales de pacientes en los cambios.
5. Redacta el título con formato Conventional Commits y el cuerpo con la plantilla de `.github/pull_request_template.md`. Marca solo las pruebas que realmente se ejecutaron.
6. Muestra el título y el cuerpo propuestos y espera confirmación antes de hacer `git push -u origin <rama>` y `gh pr create --base develop`.

Argumentos adicionales del usuario: $ARGUMENTS

No hagas merge del pull request desde este comando.
