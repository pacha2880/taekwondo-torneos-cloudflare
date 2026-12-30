# 15. Crear un usuario del equipo

Operación: `create_team_user`

## Lograr

El administrador crea usuarios con su contraseña y sus roles.

Son los primeros campos de texto y de lista: `src/validation.ts` todavía no sabe de eso. Un error dentro de una lista lleva su posición en `loc`.

El nombre repetido se compara también en letras con tilde, como dice `rules/team.md`. El `lower` de SQLite no las cambia: hay que hacerlo en JavaScript. Leer todos los nombres está bien: son unas decenas. Pruébalo en `test/`, porque ningún caso lo muestra.

## Leer

- Leer: `rules/team.md`
- Leer: `rules/fields.md`
- Leer: `rules/data.md`
- Leer: `rules/validation.md`
- Leer: `src/validation.ts`
- Leer: `src/access.ts`
- Leer: `src/passwords.ts`
- Leer: `src/team.ts`
- Leer: `src/operations/undo_forfeit.ts`

Y `npm run contract -- create_team_user`.

## Listo cuando

- `npm run cases -- create_team_user login` pasa.
- `npm run judge -- create_team_user login` pasa: las dos juntas, sobre los mismos torneos.
- En `test/` está probado que `ñANDÚ` se rechaza si ya existe `Ñandú`.

## Necesita

Las tareas 13 y 14.
