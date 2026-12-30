# 28. Editar un torneo

Operación: `update_tournament`

## Lograr

El administrador cambia los datos de un torneo, según el estado en que está.

Le suma a `src/dates.ts` la hora con zona. Tres cosas que no se ven en los casos:

- La base guarda millonésimas de segundo y `Date` llega a milésimas: lleva las otras tres cifras aparte.
- El menos de la zona puede ser `−`, que no es el guion.
- Un campo que falta no es lo mismo que uno que llega `null`: el segundo tiene su propio error.

## Leer

- Leer: `rules/tournament_update.md`
- Leer: `rules/dates_and_numbers.md`
- Leer: `src/validation.ts`
- Leer: `src/dates.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/update_team_user.ts`

Y `npm run contract -- update_tournament`.

## Listo cuando

- `npm run cases -- update_tournament` pasa.
- `npm run judge -- update_tournament` pasa.

## Necesita

La tarea 27.
