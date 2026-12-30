# 38. Ver dónde encaja un atleta

Operación: `list_eligible_categories`

## Lograr

El administrador ve en qué categorías de un torneo puede inscribirse un atleta. Es la pregunta inversa de `list_eligible_athletes`, con la misma regla de `src/eligibility.ts`.

Hoy ese archivo lee lo que pide una categoría a la vez. Un torneo tiene 242: léelas todas juntas, con los grupos de grado una sola vez. `update_athlete` va a hacer la misma búsqueda, así que déjala en un archivo compartido.

`tournament_id` es el primer dato obligatorio de una consulta: `validate` ya lo admite.

## Leer

- Leer: `rules/athletes.md`
- Leer: `rules/categories.md`
- Leer: `src/eligibility.ts`
- Leer: `src/category_view.ts`
- Leer: `src/athletes.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/get_category.ts`

Y `npm run contract -- list_eligible_categories`.

## Listo cuando

- `npm run cases -- list_eligible_categories list_eligible_athletes` pasa.
- `npm run judge -- list_eligible_categories list_eligible_athletes` pasa.
- Se lee con una cantidad fija de consultas, sin una por categoría.

## Necesita

La tarea 35.
