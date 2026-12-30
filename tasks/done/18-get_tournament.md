# 18. Ver un torneo

Operación: `get_tournament`

## Lograr

Cualquiera ve un torneo con su estado de ahora; uno en preparación, solo un `ADMIN`.

- Crear: `src/tournament.ts`. Los datos de un torneo tal como salen, su estado de ahora y buscarlo o responder 404. Lo van a usar todas las operaciones del grupo.

`src/operations/start_tournament.ts` ya arma esos datos y ya sabe cuándo es pesaje. Pasa las dos cosas a `src/tournament.ts` y úsalas desde ahí: una regla vive en un solo lugar.

Las horas guardadas llegan a la millonésima de segundo y `Date` solo a la milésima: compáralas como texto.

## Leer

- Leer: `rules/tournament.md`
- Leer: `rules/start.md`
- Leer: `src/access.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/operations/get_bracket.ts`
- Leer: `src/operations/start_tournament.ts`

Y `npm run contract -- get_tournament`.

## Listo cuando

- `npm run cases -- get_tournament start_tournament` pasa.
- `npm run judge -- get_tournament start_tournament` pasa.

## Necesita

Nada. Se puede hacer a la vez que la 22.
