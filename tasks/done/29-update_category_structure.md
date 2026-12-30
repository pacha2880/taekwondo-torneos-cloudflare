# 29. Reemplazar la estructura de categorías

Operación: `update_category_structure`

## Lograr

El administrador cambia de una vez los grupos, las divisiones y los pesos, y las categorías se ajustan solas.

Es la primera con objetos dentro de listas dentro de objetos, y la primera con números con decimales: `src/validation.ts` todavía no sabe de eso. Un error de adentro lleva su camino entero en `loc`.

De `rules/validation.md` hace falta «Orden de las comprobaciones» y la tabla de «Forma del 422»; de `rules/fields.md`, las filas de listas, textos largos y listas cerradas; de `rules/dates_and_numbers.md`, «Distinto de la API anterior» y «Número con decimales».

Con `validate_only` hace todo dentro de la transacción y después la deshace: lanza una señal propia con el resultado, y afuera la atrapa solo a ella. Así los `id` nuevos salen iguales y no queda nada guardado.

Los nombres repetidos se ordenan por el código de cada letra. `src/operations/start_tournament.ts` ya tiene esa comparación: pásala a un archivo compartido.

Borra las categorías que sobran antes que sus grupos y divisiones, o fallan las claves foráneas.

## Leer

- Leer: `rules/structure_update.md`
- Leer: `rules/structure.md`
- Leer: `src/validation.ts`
- Leer: `src/tournament.ts`
- Leer: `src/category_structure.ts`

Y `npm run contract -- update_category_structure`.

## Listo cuando

- `npm run cases -- update_category_structure get_category_structure list_categories create_tournament` pasa.
- `npm run judge -- update_category_structure` pasa.
- Las doce operaciones del grupo juntas pasan el juez: `npm run judge -- list_tournaments create_tournament get_tournament update_tournament open_registration close_registration get_category_structure update_category_structure list_categories get_category list_category_registrants list_eligible_athletes`.

## Necesita

La tarea 27.
