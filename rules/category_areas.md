# Asignar un área a muchas categorías: `assign_areas_to_categories`

Quién puede llamarla está en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`; cómo se ve una categoría, en `rules/categories.md`; la cola, en `rules/queues.md`. Se puede en cualquier estado del torneo.

## Qué llega

`area_id` es obligatorio y puede ser `null`, que deja las categorías sin área. Las categorías se eligen de una de dos formas:

- `category_ids`: hasta 1000. No importan el orden ni los repetidos.
- `age_division_id`, `gender` y `discipline`: los que lleguen se suman, y se eligen las que cumplen todos.

Un `null` vale igual que no enviarlo, y `category_ids` vacía también.

## Orden de las comprobaciones

Si alguna falla, no cambia nada.

1. El torneo no existe: 404 `Torneo no encontrado`.
2. El área no existe o es de otro torneo: 422 `El área no existe en este torneo`.
3. Llegan ids y también un filtro: 422 `Las categorías se eligen por lista de ids o por filtros (división de edad, género o modalidad), no por las dos a la vez`.
4. No llega ninguno: 422 `Falta indicar qué categorías: una lista de ids o un filtro (división de edad, género o modalidad)`.
5. Alguno de los ids no existe o es de otro torneo: 422 `Alguna categoría no existe en este torneo`.
6. La división no existe o es de otro torneo: 422 `La división de edad no existe en este torneo`.

## Qué cambia

Las categorías que ya tenían esa área no cambian, ellas ni sus combates. Responde 200 con las que cambiaron, por `id`.

Los combates pendientes y sin rounds de las que cambiaron pasan al final de la cola del área nueva, ordenados por el `id` del área donde estaban y después por su número. El área que dejan se vuelve a numerar desde 1, con los terminados incluidos. No se mueven:

- los que ya estaban en el área nueva: conservan su número;
- los que tienen rounds, los terminados y los que no están en ninguna cola.

Con `area_id` `null` no se mueve ninguno. La fase y las marcas de inspección se conservan.

| Caso | Situación | Resultado |
|---|---|---|
| assign-01 | Dos ids, el mayor primero, en preparación | 200 con las dos por `id` y todos sus datos |
| assign-02 | Una ya tenía esa área y la otra no | solo sale la segunda |
| assign-03 | La que ya tenía esa área tiene un combate en otra | lista vacía, y el combate no se mueve |
| assign-04 | `area_id` `null`, en curso | queda sin área y sus combates no se mueven |
| assign-05 | Por división de edad | las de esa división |
| assign-06 | Por género | las de ese género |
| assign-07 | Por modalidad | las de esa modalidad |
| assign-08 | Por los tres | las que cumplen los tres |
| assign-09 | Un filtro que ninguna cumple | lista vacía |
| assign-10 | Ids y un género | 422, el texto 3 |
| assign-11 | Solo `area_id` | 422, el texto 4 |
| assign-12 | `category_ids` vacía | 422, el texto 4 |
| assign-13 | `category_ids` vacía y un género | las de ese género |
| assign-14 | Ids, y los tres filtros en `null` | las de los ids |
| assign-15 | El mismo id dos veces | 200, y sale una vez |
| assign-16 | Un id que no existe junto a uno bueno | 422, el texto 5, y no cambia nada |
| assign-17 | Un id de otro torneo | 422, el texto 5 |
| assign-18 | El área no existe | 422, el texto 2 |
| assign-19 | El área es de otro torneo | 422, el texto 2 |
| assign-20 | La división no existe | 422, el texto 6 |
| assign-21 | La división es de otro torneo | 422, el texto 6 |
| assign-22 | El área no existe y no se dice qué categorías | 422, el texto 2 |
| assign-23 | El torneo no existe, y el área tampoco | 404 `Torneo no encontrado` |
| assign-24 | `{}` | 422 `missing`, solo en `area_id` |
| assign-25 | En curso: dos categorías con pendientes, uno de ellos sin rivales todavía | pasan al final en el orden que tenían, y la cola que dejan se numera desde 1 |
| assign-26 | Una categoría con un terminado, uno con rounds y un pendiente | solo se mueve el pendiente |
| assign-27 | Pendientes en dos áreas | primero los del área de `id` menor |
| assign-28 | Uno de sus pendientes ya estaba en el área nueva | conserva su número |
| assign-29 | Un pase directo | sigue sin área |
| assign-30 | Un combate listo | conserva la fase y las marcas |
| assign-31 | 1000 ids, todos el mismo | 200 |
| assign-32 | 1001 ids | 422 `too_long`, `Puede tener hasta 1000 elementos` |
| assign-33 | Fallan los cinco campos | 422 con los cinco, en el orden del contrato |
| assign-34 | La mesa | 403 `No tienes permiso para esta acción`, y no cambia nada |
| assign-35 | Sin token | 401 `No autenticado: falta el token de acceso`, y no cambia nada |
| assign-36 | Un usuario del equipo con rol `ADMIN` | 200 |
| assign-37 | Torneo finalizado | 200 |
| assign-38 | Un JSON roto, sin token | 422 `json_invalid` |
| assign-39 | El filtro alcanza también a categorías de otro torneo | solo cambian las del torneo de la ruta |
| assign-40 | De un área a otra, en una categoría que ya tenía área, sin combates | 200 con el área nueva |
| assign-41 | Un id que no existe y un género | 422, el texto 3 |
| assign-42 | Un pendiente que está sin área, junto a otro que está en la cola | solo pasa el segundo |
