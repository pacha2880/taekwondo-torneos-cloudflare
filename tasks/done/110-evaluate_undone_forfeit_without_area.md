# 110. Evaluar: un retiro deshecho cuando ya no está su área

## Lograr

Una recomendación para gap-ae de `rules/gaps.md`, con lo que cuesta y lo que puede romper. No se cambia `src/` en esta tarea: decide Pacha, que la pidió el 2026-12-30.

El problema: se registra un retiro, se borra el área de ese combate y se deshace el retiro. El combate vuelve a estar pendiente, pero sin área: no sale en ninguna cola, `move_match_to_area` lo rechaza (`move-26`) y asignar el área a su categoría no lo toma. Solo lo ve quien abre la llave.

Ya se sabe:

- `delete_area` les quita el área y el número a los terminados, y un retiro cuenta como terminado (`delarea-12`). `undo_forfeit` no toca ninguno de los dos.
- La API anterior hace lo mismo: pasa 6 veces en las partidas. En las cinco `area-…`, que se miraron, la categoría sí tenía un área nueva; por ejemplo `area-000000`, paso 54.
- Si a la categoría no le quedaban pendientes, queda sin área (`delarea-14`): «el área de su categoría» puede no existir. Una llave de exhibición no tiene categoría.

Compara al menos estas tres:

| Opción | Qué hace |
|---|---|
| A, la propuesta | al deshacer, si no tiene área, va al final de la cola del área de su categoría; si no hay, a la de menos carga, como una exhibición nueva (`addBracketToQueue`) |
| B | al borrar el área, los retiros que se pueden deshacer pasan a otra junto con los pendientes |
| C | se deja como está, y `move_match_to_area` acepta un pendiente sin área |

De cada una: qué ve la mesa y qué ve la pantalla en vivo; qué pasa con el combate siguiente, que también vuelve a esperar; qué pasa con una exhibición; qué reglas y casos cambian, y cuántas partidas habría que volver a grabar.

## Leer

- Leer: `rules/queues.md`
- Leer: `src/area_queues.ts`
- Leer: `src/operations/undo_forfeit.ts`
- Leer: `src/operations/delete_area.ts`

De `rules/areas.md`, la parte «Borrar un área».

## Listo cuando

- El problema se reprodujo con un caso escrito, sin subirlo: está en la descripción del PR, con lo que respondió cada paso.
- Cada opción se probó en una copia del código, no solo se pensó.
- El PR queda en borrador. Empieza con «Espera a Pacha:», la recomendación y una sola pregunta de sí o no, y trae escrita la tarea que lo haría si dice que sí.

## Necesita

Nada.
