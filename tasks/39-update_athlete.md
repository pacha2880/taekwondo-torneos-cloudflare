# 39. Editar un atleta

Operación: `update_athlete`

## Lograr

El administrador corrige los datos de un atleta. Si con eso deja de encajar en una categoría inscrita, la inscripción pasa a la que le toca o se retira, con confirmación.

- Que cambie de verdad se mira contra lo guardado: `40.0` y `40` son el mismo peso.
- El 409 de un torneo en curso va antes que pedir confirmación, aunque su categoría esté después en el orden.
- La categoría nueva se busca con lo que dejó la tarea 38, en el torneo de cada inscripción.
- El nombre completo de una categoría lo da `src/category_name.ts`.
- Un campo que falta no es lo mismo que uno `null`: en `ci` y `height_cm`, `null` borra. `src/operations/update_tournament.ts` tiene un ejemplo.

## Leer

- Leer: `rules/athlete_update.md`
- Leer: `rules/athletes.md`
- Leer: `src/athletes.ts`
- Leer: `src/eligibility.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/create_athlete.ts`

Y `npm run contract -- update_athlete`.

## Listo cuando

- `npm run cases -- update_athlete list_categories get_tournament_ranking` pasa: dos casos usan más de una.
- `npm run judge -- update_athlete` pasa.
- Las nueve operaciones del grupo juntas pasan el juez: `npm run judge -- list_clubs create_club get_club update_club create_athlete list_athletes get_athlete update_athlete list_eligible_categories`.

## Necesita

Las tareas 31, 34, 37 y 38.
