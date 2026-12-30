# 64. La foto de la pantalla en vivo

Operación: `get_live_board`

## Lograr

Cualquiera ve de una vez todas las áreas de un torneo. Pedirla otra vez sin cambios no lee filas de la base.

- Crear: `src/live_boards.ts`. Guarda en la memoria del objeto, por torneo, **todos** los combates del torneo y no solo los pendientes: con eso se arma la foto, y las tareas 66 y 67 sacan de ahí los de un atleta o un club.
- **Cómo saber si algo cambió, sin leer filas:** `SELECT total_changes()` cuenta las filas que cambiaron desde que el objeto despertó y no gasta cupo. Si no es el número de la última vez, lo guardado en memoria se tira y se lee de nuevo. No depende de que cada operación avise: el juez y los casos escriben directo en la base. Se comprobó en el ensayo.
- Los combates de un torneo se buscan por su categoría, que tiene índice; los de exhibición, por `category_id IS NULL`. `brackets.tournament_id` no tiene índice y recorrería los de todos los torneos.
- `src/match_view.ts` busca por una llave: que también acepte una lista. De `src/queue_view.ts` salen los datos de la llave, los clubes y la hora estimada: no los repitas. Al estimar, que la hora de inicio y la duración le lleguen, en lugar de buscarlas.
- El estado se calcula en cada pedido con `currentStatus`, aunque el resto salga de la memoria (live-09).
- La marca es un resumen del texto que se manda, por ejemplo `createHash` de `node:crypto`. Un contador no sirve: vuelve a empezar cuando el objeto duerme (live-20 y live-21).
- Crear: `src/live_access.ts`, con «se puede ver, o 404». Lo usa también la tarea 65.

## Leer

- Leer: `rules/live.md`
- Leer: `src/match_view.ts`
- Leer: `src/queue_view.ts`
- Leer: `src/tournament.ts`
- Leer: `src/api.ts`
- Leer: `src/areas.ts`

Y `npm run contract -- get_live_board`.

## Listo cuando

- `npm run cases -- get_live_board call_match_to_inspection undo_match_call create_round_score create_club update_tournament open_registration` pasa.
- `npm run cases -- get_area_queue get_bracket` sigue pasando.
- `npm run judge -- get_live_board` pasa.
- En `test/quota.test.ts` está medido, con el torneo de 300 recién iniciado, que la foto lee 2.500 filas o menos la primera vez y 0 la segunda. Lo medido corrige «Pantalla en vivo» de `QUOTA.md`.

## Necesita

La tarea 62.
