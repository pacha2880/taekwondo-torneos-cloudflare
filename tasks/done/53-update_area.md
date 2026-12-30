# 53. Editar un área

Operación: `update_area`

## Lograr

El administrador cambia el nombre o el color.

- Buscar un área, con el estado de su torneo, o responder 404 va en `src/areas.ts`: lo usan también la cola, reordenar y borrar.
- El 422 de los campos en `null` ya está escrito en `src/operations/update_tournament.ts`. Con esta son dos operaciones: déjalo en un solo lugar.

## Leer

- Leer: `rules/areas.md`
- Leer: `src/areas.ts`
- Leer: `src/operations/create_area.ts`
- Leer: `src/operations/update_tournament.ts`
- Leer: `src/operations/update_club.ts`

Y `npm run contract -- update_area`.

## Listo cuando

- `npm run cases -- update_area update_tournament` pasa.
- `npm run judge -- update_area update_tournament` pasa.

## Necesita

La tarea 52.
