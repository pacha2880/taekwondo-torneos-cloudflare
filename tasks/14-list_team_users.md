# 14. Ver el equipo

Operación: `list_team_users`

## Lograr

El administrador ve a todos los usuarios del equipo, también a los desactivados.

- Crear: `src/team.ts`. Los datos de un usuario del equipo tal como salen. Lo van a usar crear y editar usuarios.

## Leer

- Leer: `rules/team.md`
- Leer: `rules/access.md`
- Leer: `src/access.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/operations/undo_forfeit.ts`

Y `npm run contract -- list_team_users`.

## Listo cuando

- `npm run cases -- list_team_users` pasa.
- `npm run judge -- list_team_users` pasa.
- Se lee con una cantidad fija de consultas, sin una por usuario.

## Necesita

La tarea 12. Se puede hacer a la vez que la 13.
