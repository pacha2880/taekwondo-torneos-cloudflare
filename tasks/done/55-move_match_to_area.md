# 55. Mover un combate a otra área

Operación: `move_match_to_area`

## Lograr

El administrador pasa un combate pendiente al final de la cola de un área.

- Pasar combates al final de una cola, y volver a numerar la que dejan, va en `src/area_queues.ts`. Lo van a usar asignar áreas y borrar un área.
- Los números que no cambian no se guardan otra vez: cada fila escrita gasta cupo.
- Que un área sea del torneo, o el 422, va en `src/areas.ts`: lo usa también asignar.
- El 409 de «en curso» lo usa también reordenar.

## Leer

- Leer: `rules/queues.md`
- Leer: `src/areas.ts`
- Leer: `src/area_queues.ts`
- Leer: `src/match_progress.ts`
- Leer: `src/match_view.ts`
- Leer: `src/operations/forfeit_match.ts`

Y `npm run contract -- move_match_to_area`.

## Listo cuando

- `npm run cases -- move_match_to_area start_tournament` pasa.
- `npm run judge -- move_match_to_area start_tournament` pasa.

## Necesita

La tarea 54.
