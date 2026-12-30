# 12. Quién soy

Operación: `read_current_user`

## Lograr

Quien envía un token ve su usuario y sus roles de ahora. Es la primera operación que acepta cualquier rol: `src/access.ts` solo sabe exigir uno.

Agrega a `src/stored_values.ts` una función con los roles tal como salen: en minúsculas y en orden. La van a usar las otras cuatro operaciones del equipo.

## Leer

- Leer: `rules/team.md`
- Leer: `rules/access.md`
- Leer: `src/access.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/operations/undo_forfeit.ts`

Y `npm run contract -- read_current_user`.

## Listo cuando

- `npm run cases -- read_current_user` pasa.
- `npm run judge -- read_current_user` pasa.

## Necesita

Nada.
