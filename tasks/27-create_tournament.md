# 27. Crear un torneo

Operación: `create_tournament`

## Lograr

El administrador crea un torneo, que nace con dos áreas, la estructura inicial y sus 242 categorías.

- Crear: `src/dates.ts`. Leer una fecha. `update_tournament` le va a sumar la hora con zona.

Qué categorías corresponden a una estructura, y guardar los límites, lo va a usar también `update_category_structure`: escríbelo en `src/category_structure.ts`, a partir de los grupos, las divisiones y los límites guardados. Aquí solo se crean; borrar y actualizar llega con la 29.

De `rules/dates_and_numbers.md` hacen falta «Fecha», lo que dice «Hora con zona» de cómo se escribe, y «Número como instante».

Tres cosas que no se ven en los casos:

- `Date` acepta `2026-02-30` y lo pasa a marzo: comprueba que el día que sale sea el que llegó.
- Los `id` de categorías y límites siguen el orden de `rules/structure.md`: el juez los compara.
- Guarda las categorías con un solo `INSERT` desde `json_each`, como las llaves en `src/operations/start_tournament.ts`.

## Leer

- Leer: `rules/tournament.md`
- Leer: `rules/structure.md`
- Leer: `src/validation.ts`
- Leer: `src/tournament.ts`
- Leer: `src/category_structure.ts`

Y `npm run contract -- create_tournament`.

## Listo cuando

- `npm run cases -- create_tournament get_category_structure list_categories` pasa: dos casos usan las tres.
- `npm run judge -- create_tournament` pasa.

## Necesita

Las tareas 23 y 25.
