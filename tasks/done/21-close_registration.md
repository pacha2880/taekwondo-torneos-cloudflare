# 21. Cerrar las inscripciones

Operación: `close_registration`

## Lograr

El administrador pasa el torneo a pesaje antes de la fecha límite.

En la base no cambia `status`: cambia `registration_deadline`, y desde ese instante es pesaje.

## Leer

- Leer: `rules/tournament.md`
- Leer: `rules/start.md`
- Leer: `src/access.ts`
- Leer: `src/tournament.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/operations/undo_forfeit.ts`

Y `npm run contract -- close_registration`.

## Listo cuando

- `npm run cases -- close_registration start_tournament` pasa: un caso usa las dos.
- `npm run judge -- close_registration` pasa.

## Necesita

La tarea 18. Se puede hacer a la vez que la 20.
