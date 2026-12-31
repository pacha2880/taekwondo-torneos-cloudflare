# 122. Guardar en qué orden va cada área: edades y poomsae

## Para qué

Quien organiza el torneo anuncia un cronograma: por ejemplo, empieza poomsae en un área y, en paralelo, solo los combates de infantiles en la otra. Hoy la cola de cada área va por ronda y mezcla las edades, y poomsae no aparece en ninguna. Vio una pantalla de muestra donde arrastra las edades y poomsae para elegir qué va primero en cada área, y confirmó que es eso (2026-12-31). La pantalla no es definitiva: puede cambiar cómo se ve, no qué se guarda.

Son cuatro tareas, en orden: esta guarda y muestra; la 123 arma las colas al iniciar; la 124 deja cambiarlo en curso; la 125 corrige las horas estimadas.

**Sin un orden guardado, todo sigue como hoy.** Por eso no hay que volver a grabar partidas: la API anterior no tiene esto, y el juez tiene que seguir sin diferencias en las cuatro.

## Lograr

Cada área tiene una lista ordenada de bloques. Un bloque es poomsae entero o una división de edad, con sus combates. Festival también es un bloque, aunque no tiene combates. No lleva hora ni duración.

Dos operaciones nuevas. Son las primeras que la API anterior no tiene:

| Operación | Ruta | Quién |
|---|---|---|
| `get_area_order` | `GET /api/v1/tournaments/{tournament_id}/area-order` | como `list_areas` |
| `replace_area_order` | `PUT /api/v1/tournaments/{tournament_id}/area-order` | `ADMIN` |

**Lo que llega al guardar:**

```json
{"areas": [
  {"area_id": 1, "blocks": [{"kind": "poomsae"}, {"kind": "age_division", "age_division_id": 3}]},
  {"area_id": 2, "blocks": [{"kind": "age_division", "age_division_id": 2}]}
]}
```

Reemplaza el orden entero: un área que no llega queda sin bloques, y `{"areas": []}` lo borra.

**Lo que responden las dos:** todas las áreas del torneo por `id`, también las que no tienen bloques.

| Campo | Qué es |
|---|---|
| `area_id`, `area_name` | el área |
| `blocks` | sus bloques, en orden |
| `blocks[].kind` | `poomsae` o `age_division` |
| `blocks[].age_division_id`, `name` | la división y su nombre; en poomsae, nulo y `Poomsae` |
| `blocks[].category_ids` | las categorías del bloque asignadas a esa área, por `id`. Sirve para unir el bloque con los combates de `get_area_queue` |
| `blocks[].total`, `pending` | en una edad, los combates de esas categorías que están en la cola de esa área, y cuántos no terminaron; en poomsae, los inscritos, y cuántos no tienen puntaje ni ausencia; en Festival, los inscritos, y `pending` nulo, porque no se carga ningún resultado |

En poomsae y en Festival, `total` y `pending` son nulos para quien todavía no puede ver los inscritos: sin token con las inscripciones abiertas, igual que `has_registrants` en `list_categories` (`categories-10`).

Poomsae termina solo, cuando `pending` llega a 0. No hay un botón para marcarlo: sería algo más que olvidar.

**Al guardar, el orden manda sobre el área de cada categoría.** Si una categoría ya tenía un área donde su bloque no está, y su bloque está en otra, queda sin área y la recibe al iniciar (tarea 123). Las demás no cambian.

**Orden de las comprobaciones.** Si alguna falla, no cambia nada.

1. El torneo no existe: 404 `Torneo no encontrado`.
2. Está en curso: 409 `El orden de las áreas solo se cambia antes de iniciar el torneo`. Lo quita la tarea 124.
3. Está finalizado: 409 `El torneo ya terminó: el orden de las áreas no se puede cambiar`.
4. Un área no existe o es de otro torneo: 422 `El área no existe en este torneo`.
5. Una división no existe o es de otro torneo: 422 `La división de edad no existe en este torneo`.

Son errores de formato, como el id repetido de `reorder_area_queue`: un área repetida, `Un área no puede repetirse`, y un bloque repetido dentro de un área, `Un bloque no puede repetirse en la misma área`.

**Otras operaciones que lo tocan:**

- `delete_area` borra también los bloques del área.
- `update_category_structure` borra también los de una división que se quita.
- `create_area` empieza sin bloques.
- `assign_areas_to_categories` sigue igual, y vale lo último que se hizo.

## Decidido

Pacha dijo que sí el 2026-12-31:

- **El mismo bloque puede estar en dos áreas.** Entonces sus categorías se reparten entre ellas, y cada categoría sigue entera en una.
- **El orden sirve para organizarse al principio.** Después cada combate se mueve de lugar o de área, como los bloques. Eso ya existe y no cambia: `move_match_to_area` lo pasa al final de otra área y `reorder_area_queue` lo pone en su lugar.
- **Poomsae es un solo bloque**, sin separar por edad, por ahora.
- **Festival es un bloque sin peleas:** todos reciben oro. Solo ocupa su lugar en el orden y muestra a sus participantes, que ya salen en `list_category_registrants` con cada `id` de `category_ids`. No hace falta otra operación.
- **El orden es público**, como las áreas: es el cronograma. Lo propuso la sesión, y no lo objetó.

## Cuidado

- La base ya está publicada. `createMissingTables`, en `src/database.ts`, vuelve sin hacer nada si existe `calculated_results`: la tabla nueva tiene que crearse también en una base que ya tiene todo lo demás. Una prueba parte de esa base.
- Guardar el orden cambia `categories.area_id`. Ningún disparador de `src/calculated_results.sql` mira esa columna: compruébalo.
- Los errores de formato nombran el camino entero: `["body", "areas", 0, "blocks", 1, "kind"]`.

## Leer

- Leer: `src/areas.ts`
- Leer: `src/database.ts`
- Leer: `src/operations/assign_areas_to_categories.ts`
- Leer: `src/operations/update_category_structure.ts`
- Leer: `rules/areas.md`
- Crear: `rules/area_order.md`

## Listo cuando

- Las reglas están en `rules/area_order.md`, en tablas numeradas, con un caso por fila, primero en rojo. Hay casos para cada comprobación, el mismo bloque en dos áreas, Festival con inscritos y sin ellos, un área que no llega, `{"areas": []}`, la categoría que pierde su área y la que la conserva, las cantidades de poomsae sin token antes y después del pesaje, y las tres operaciones que borran o crean.
- Las dos operaciones están en `contract/`, `rules/access.md` y `CONTRACT.md`, que dice que son las que la API anterior no tiene.
- `QUOTA.md` dice cuánto lee `get_area_order` con 300 inscritos, medido en `test/quota.test.ts`.
- El juez entero sigue sin diferencias.

## Necesita

- Nada antes. Toca `contract/`, `rules/`, `cases/` y la base: lleva la etiqueta `cambia-reglas`, con el sí de Pacha de arriba.
