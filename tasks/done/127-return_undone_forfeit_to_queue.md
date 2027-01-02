# 127. Un retiro deshecho vuelve a una cola

## Lograr

Cierra gap-ae. Pacha lo decidió el 2027-01-01, con la evaluación de la tarea 110: https://github.com/pacha2880/taekwondo-torneos-cloudflare/pull/194.

Se registra un retiro, se borra el área de ese combate y se deshace el retiro. Hoy el combate queda pendiente y sin área: no sale en ninguna cola ni en la pantalla en vivo, y no se puede mover.

**La regla nueva:** si al deshacer el retiro el combate no tiene área, vuelve a una cola:

1. Si su combate siguiente está en una cola, justo antes de él: toma su área y su número, y ese combate y los que van detrás suben uno.
2. Si no, al final de la cola del área de su categoría.
3. Si su categoría no tiene área, o es una exhibición, al final de la cola del área con menos carga, como una exhibición nueva; con igual carga, la de `id` menor.

**No cambia:** un combate que todavía tiene su área conserva su número. Tampoco cambian el área de la categoría, `delete_area` (`delarea-12`) ni `move_match_to_area` (`move-26`).

## Ya se sabe

- `moveToEndOfQueue` y `findLeastLoadedArea`, en `src/area_queues.ts`, ya hacen los puntos 2 y 3. `addBracketToQueue` no sirve: mueve también los demás pendientes de la llave.
- Con el punto 1 cambian de número combates de otras llaves. `liveBoards.saveMatch` avisa solo de la llave tocada: se probó, y la pantalla en vivo mostró dos combates con el número 2. Con `storage.transactionSync` sale bien, pero hace releer el torneo entero si alguien mira: úsalo solo cuando el combate vuelve a una cola, y deja `saveMatch` para los demás. Ninguna prueba que ya existe lo nota: hace falta el caso.
- En la prueba fueron 17 líneas nuevas, y pasaron todos los casos y las pruebas, también la de cuota.

## El juez va a fallar, y es a propósito

Las partidas graban lo de hoy: 6 pasos en 6 partidas, `area-000000`, `area-000020`, `area-000032`, `area-000041`, `area-000047` y `exhibition-000036`, contado el 2027-01-01. Haz el mismo cambio en `dev` de la API anterior, en su propio PR, y vuelve a grabar las clases `area` y `exhibition`. No saltes partidas ni le enseñes al juez a perdonarlas. Comprueba, contando otra vez, que las nuevas siguen teniendo el caso.

## Leer

- Leer: `rules/queues.md`
- Leer: `src/area_queues.ts`
- Leer: `src/operations/undo_forfeit.ts`
- Leer: `src/live_boards.ts`

De `rules/match.md`, la parte «Deshacer un retiro».

## Listo cuando

- Cada situación tiene su fila en `rules/match.md` y su caso, primero en rojo:
  - el siguiente está en la cola del área de su categoría, y en la de otra;
  - detrás del siguiente hay un combate de otra llave, mirando la pantalla en vivo;
  - una final, con área en su categoría y sin ella;
  - una exhibición;
  - dos áreas con igual carga;
  - un retiro con un round cargado: queda en combate y sale como el actual, salvo que haya otro en combate antes en esa cola: ahí vale `live-02`;
  - semifinal y final por retiro, deshechas en ese orden inverso: quedan en la misma cola, la semifinal primero;
  - el área no se borró: conserva su número.
- gap-ae ya no está en `rules/gaps.md`.
- `npm run judge -- undo_forfeit --all` pasa con las partidas nuevas.

## Necesita

- El repo `taekwondo-tournament-manager`. Toca `rules/`, `cases/` y `judge/`: lleva la etiqueta `cambia-reglas`, con el sí de Pacha de arriba.
- Conviene hacerla junto con la 115: también vuelve a grabar `area` y `exhibition`, y así se graba una sola vez.
