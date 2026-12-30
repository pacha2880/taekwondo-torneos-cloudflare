# 35. Ver un atleta

Operación: `get_athlete`

## Lograr

El administrador ve un atleta con todos sus datos. Hay menores y salen CI, fecha de nacimiento, peso y estatura: comprueba el permiso antes de leer nada.

- Crear: `src/athletes.ts`. Buscar un atleta o responder 404, y sus datos tal como salen, con su club. Lo van a usar las demás del grupo.

`src/operations/list_eligible_athletes.ts` ya arma esos mismos datos para una lista, con una sola consulta de clubes: pasa eso al archivo compartido y úsalo en las dos.

## Leer

- Leer: `rules/athletes.md`
- Leer: `rules/data.md`
- Leer: `src/access.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/operations/get_tournament.ts`
- Leer: `src/operations/list_eligible_athletes.ts`

Y `npm run contract -- get_athlete`.

## Listo cuando

- `npm run cases -- get_athlete list_eligible_athletes` pasa.
- `npm run judge -- get_athlete list_eligible_athletes` pasa.

## Necesita

Nada. Se puede hacer a la vez que la 31 y la 32.
