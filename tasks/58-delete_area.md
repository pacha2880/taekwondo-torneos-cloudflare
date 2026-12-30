# 58. Borrar un área

Operación: `delete_area`

## Lograr

El administrador borra un área y sus combates pendientes se reparten entre las que quedan.

- Elegir el área con menos carga, y con igual carga la de `id` menor, ya lo hace `src/area_queues.ts` al iniciar el torneo. Déjalo en un solo lugar.
- Lo que cuenta como carga no es igual en los dos: aquí un combate con rounds no suma. Al iniciar no hay ninguno.
- Responde 204 sin cuerpo.

## Leer

- Leer: `rules/areas.md`
- Leer: `src/areas.ts`
- Leer: `src/area_queues.ts`
- Leer: `src/operations/move_match_to_area.ts`
- Leer: `src/operations/delete_registration.ts`

Y `npm run contract -- delete_area`.

## Listo cuando

- `npm run cases -- delete_area list_areas start_tournament` pasa.
- `npm run judge -- delete_area list_areas start_tournament` pasa.

## Necesita

Las tareas 51 y 55.
