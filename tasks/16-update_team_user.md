# 16. Editar un usuario del equipo

Operación: `update_team_user`

## Lograr

El administrador cambia la contraseña, los roles o si está activo. Vale desde el pedido siguiente, también para quien ya tenía un token.

Es la primera operación con campos de sí o no, y la primera que rechaza un campo de más: `src/validation.ts` todavía no sabe de eso.

## Leer

- Leer: `rules/team.md`
- Leer: `rules/fields.md`
- Leer: `rules/validation.md`
- Leer: `rules/data.md`
- Leer: `src/validation.ts`
- Leer: `src/passwords.ts`
- Leer: `src/team.ts`
- Leer: `src/operations/create_team_user.ts`

Y `npm run contract -- update_team_user`.

## Listo cuando

- `npm run cases -- login read_current_user list_team_users create_team_user update_team_user` pasa.
- `npm run judge -- login read_current_user list_team_users create_team_user update_team_user` pasa: las cinco juntas, sobre los mismos torneos.

## Necesita

La tarea 15.
