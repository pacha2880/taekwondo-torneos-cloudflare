# 23. Ver las categorías

Operación: `list_categories`

## Lograr

La lista de categorías, con cinco filtros que se suman.

Es la primera operación que lee la consulta: `src/validation.ts` todavía no sabe de eso.

Quien no es `ADMIN` no puede averiguar dónde hay inscritos antes del pesaje. `list_category_registrants` usa la misma regla: déjala en un archivo compartido.

**Cuida las filas leídas.** La van a pedir todos los teléfonos y un torneo tiene 242 categorías. Unir cada una con su torneo, su división, su grupo y su llave lee unas 790 filas por pedido. Con lo que sigue leyó 340, con diez torneos guardados:

- Los grupos y las divisiones se leen aparte y por `id`, solo los que usan esas categorías. No tienen índice por torneo: buscarlos por `tournament_id` recorre los de todos.
- La llave se mira con `EXISTS` por `category_id`, que sí tiene índice.
- Qué torneos están en preparación se averigua antes, una sola vez, y no categoría por categoría.

## Leer

- Leer: `rules/categories.md`
- Leer: `rules/dates_and_numbers.md`
- Leer: `src/access.ts`
- Leer: `src/validation.ts`
- Leer: `src/category_view.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/get_category.ts`

Y `npm run contract -- list_categories`.

## Listo cuando

- `npm run cases -- list_categories get_category` pasa.
- `npm run judge -- list_categories get_category` pasa.
- En `test/` está medido que con diez torneos guardados y uno de 242 categorías y 60 llaves, `?tournament_id=1` lee 350 filas o menos. El número medido va a la sección «Ver las categorías» de `QUOTA.md`.

## Necesita

Las tareas 18 y 22.
