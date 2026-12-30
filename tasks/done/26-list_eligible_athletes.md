# 26. Ver quién encaja en una categoría

Operación: `list_eligible_athletes`

## Lograr

El administrador ve los atletas que pueden inscribirse en una categoría.

Salen CI, fecha de nacimiento, peso y estatura: comprueba el permiso antes de leer nada.

La regla de quién encaja la van a usar inscribir y pesar, así que no la escribas dentro de la operación:

- Crear: `src/eligibility.ts`.

## Leer

- Leer: `rules/categories.md`
- Leer: `rules/structure.md`
- Leer: `rules/data.md`
- Leer: `src/access.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/category_structure.ts`
- Leer: `src/operations/get_category.ts`

Y `npm run contract -- list_eligible_athletes`.

## Listo cuando

- `npm run cases -- list_eligible_athletes` pasa.
- `npm run judge -- list_eligible_athletes` pasa.

## Necesita

Las tareas 22 y 25.
