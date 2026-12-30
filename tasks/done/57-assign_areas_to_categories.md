# 57. Asignar un área a muchas categorías

Operación: `assign_areas_to_categories`

## Lograr

El administrador elige categorías por `id` o por filtros y les pone un área. En curso, sus combates pendientes pasan a esa cola.

- `category_ids` admite mil. Una consulta de Cloudflare admite cien parámetros: usa `json_each`, como `src/category_view.ts`.
- Mover los combates ya está en `src/area_queues.ts`.

## Leer

- Leer: `rules/category_areas.md`
- Leer: `src/areas.ts`
- Leer: `src/area_queues.ts`
- Leer: `src/category_view.ts`
- Leer: `src/sql_filters.ts`
- Leer: `src/validation.ts`
- Leer: `src/operations/move_match_to_area.ts`

Y `npm run contract -- assign_areas_to_categories`.

## Listo cuando

- `npm run cases -- assign_areas_to_categories list_categories` pasa.
- `npm run judge -- assign_areas_to_categories list_categories` pasa.

## Necesita

La tarea 55.
