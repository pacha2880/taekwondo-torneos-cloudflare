# 127. Crear los combates de Festival durante el torneo

## Para qué

Festival, hasta 9 años, no tiene llaves: las peleas se arman en el momento, con los niños que están. Pacha eligió el 2026-12-31 que la mesa las vaya creando y que entren en la cola en el lugar de Festival: si el área tiene Cadete, Festival y Junior, quedan entre Cadete y Junior.

## Lograr

Una operación nueva, que la API anterior no tiene:

| Operación | Ruta | Quién |
|---|---|---|
| `create_festival_bracket` | `POST /api/v1/tournaments/{tournament_id}/festival-brackets` | `CONTROL_TABLE` |

Llegan `athlete_ids`, 2 o más sin repetir, y `area_id`, que puede faltar o ser nulo. Responde 201 con la forma de `get_exhibition_bracket`.

**Es una llave de exhibición con otros atletas y otro lugar en la cola.** El sorteo, los rounds para ganar, cargar el resultado, el retiro y la corrección son los de `rules/exhibition.md` y no cambian. Tampoco suma al podio ni al ranking: Festival sigue sumando como hoy. Sale en `list_exhibition_brackets` y `get_exhibition_bracket`.

1. El torneo no existe: 404 `Torneo no encontrado`.
2. No está en curso: 409 `Los combates de Festival solo se arman con el torneo en curso`.
3. Alguno no está inscrito en Festival de este torneo: 422 `No están inscritos en Festival de este torneo: Ana, 99`, con los nombres en el orden en que llegaron. De quien no existe sale el `id`.
4. El área no existe o es de otro torneo: 422 `El área no existe en este torneo`.

El nombre es `Festival N`, con el mismo cálculo de N que `Exhibición N`, contando solo las de Festival. Un niño puede estar en varias, y se pueden juntar niñas y niños.

**En qué área.** La que llega. Si no llega, la que tenga el bloque de Festival; si hay más de una, la que tenga menos combates por pelear; con igual cantidad, la de `id` menor. Si ninguna lo tiene, como una de exhibición.

**En qué lugar de la cola,** si esa área tiene el bloque de Festival:

1. Después de todos los combates de Festival que ya están en esa cola.
2. Si todavía no hay ninguno, antes del primer combate pendiente, sin llamar, de un bloque que va después de Festival. Si no hay, al final.
3. Nunca antes de uno terminado, en combate, llamado o listo: si el lugar cae antes, va justo después del último de esos.

Los que quedan detrás se corren. Si el área no tiene el bloque, va al final.

| Situación | Cola |
|---|---|
| Cadete, Festival y Junior, y se crean dos combates | los de Cadete, los dos de Festival en el orden en que se crearon, y los de Junior |

**Otras operaciones:**

- `delete_exhibition_bracket` borra también una de Festival, y en ese caso la mesa puede.
- `replace_area_order` con el torneo en curso mueve los combates de Festival con su bloque, por orden de creación, y no al final con los de exhibición.
- `get_area_order` cuenta en Festival los combates, como en las demás edades, y suma `registrants`, cuántos inscritos hay en las categorías del bloque. En los demás bloques es nulo.
- `finish_tournament` ya frena si queda uno pendiente, con su nombre.

## Propuesto por la sesión

- Los arma la mesa, y no solo un `ADMIN` como en exhibición: pasa a cada rato y en el área.
- Se gana con 2 rounds, como en exhibición. **Falta que Abel diga si en Festival se anota quién ganó.** Si no se anota, hace falta otra forma de terminar el combate, y es otra tarea: no frena esta.

## Cuidado

- `brackets.category_id` es único, así que varias llaves no pueden llevar la categoría de Festival. Hay que guardar aparte cuáles son de Festival, con una tabla que se cree también en la base ya publicada, como en la 122. No lo deduzcas de los atletas ni del nombre: un niño puede cambiar de categoría.
- Son menores: nunca salen CI, fecha de nacimiento, peso ni estatura, tampoco en los errores.

## Leer

- Leer: `src/operations/create_exhibition_bracket.ts`
- Leer: `src/exhibitions.ts`
- Leer: `src/area_queues.ts`
- Leer: `rules/exhibition.md`
- Crear: `rules/festival.md`

De `rules/area_order.md`, las partes que tocan Festival.

## Listo cuando

- Las reglas están en `rules/festival.md`, con un caso por fila, primero en rojo. Hay casos para cada comprobación; el primero, el segundo y uno creado cuando Junior ya empezó; uno llamado de Junior; el bloque en una, en dos y en ninguna área; el bloque al final; borrar uno la mesa; que no pueda borrar una de exhibición; y que el podio y el ranking no cambian.
- La pantalla en vivo muestra el combate nuevo en su lugar.
- La operación está en `contract/`, `rules/access.md` y `CONTRACT.md`, y `QUOTA.md` dice cuánto gasta crear uno.
- El juez entero sigue sin diferencias.

## Necesita

- La 124. Toca `contract/`, `rules/`, `cases/` y la base: lleva la etiqueta `cambia-reglas`, con lo que eligió Pacha arriba como su sí.
