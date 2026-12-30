# 24. Ver los inscritos de una categoría

Operación: `list_category_registrants`

## Lograr

La lista de inscritos, con datos públicos y nada más. Hay menores: el pesaje sale como estado, nunca en kilos.

## Leer

- Leer: `rules/categories.md`
- Leer: `rules/data.md`
- Leer: `src/access.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/get_category.ts`
- Leer: `src/operations/list_categories.ts`

Y `npm run contract -- list_category_registrants`.

## Listo cuando

- `npm run cases -- list_category_registrants` pasa.
- `npm run judge -- list_category_registrants` pasa.
- Se lee con una cantidad fija de consultas, sin una por inscrito.

## Necesita

La tarea 23.
