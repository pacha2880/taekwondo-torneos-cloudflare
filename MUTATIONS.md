# Errores a propósito

Cuarenta errores verosímiles, puestos de a uno en `src/` el 2026-12-29 sobre el commit `d3653d7`, para ver quién los detecta. Un error que nadie detecta es un caso que falta.

| | Casos, antes | Juez | Casos, ahora |
|---|---:|---:|---:|
| Detectados de 40 | 26 | 34 | 40 |

- **Casos, antes:** los 159 que había. **Casos, ahora:** los 185 que quedaron al agregar 26.
- **Juez:** la primera partida, de 100, donde aparece la diferencia. Donde dice «no», tampoco apareció con las 1000, jugando las operaciones que ese error toca.
- Los casos y el juez se complementan: 11 errores los detectaba solo el juez, 3 solo los casos y 3 ninguno de los dos.

| N.º | Error | Archivo | Lo detectan los casos | Lo detecta el juez | Caso nuevo |
|---:|---|---|---|---|---|
| 1 | El round lo gana el lado con menos puntos | `src/operations/create_round_score.ts` | `validation-21`, `round-11` y 7 más | 000000, paso 20 |  |
| 2 | Se puede saltear un round | `src/operations/create_round_score.ts` | `validation-18`, `round-09` | 000000, paso 56 |  |
| 3 | Se carga un round aunque falte el atleta rojo | `src/operations/create_round_score.ts` | no | 000006, paso 37 | `round-19` |
| 4 | El empate se mira antes que el número de round | `src/operations/create_round_score.ts` | `round-08` | no |  |
| 5 | Gana quien se retira | `src/operations/forfeit_match.ts` | `forfeit-06`, `forfeit-07`, `forfeit-08` | 000000, paso 17 |  |
| 6 | Se retira a un atleta que no está en el combate | `src/operations/forfeit_match.ts` | `forfeit-05` | 000008, paso 28 |  |
| 7 | Se registra un retiro en un combate ganado sin pelear | `src/operations/forfeit_match.ts` | no | 000000, paso 22 | `forfeit-10`, `forfeit-11` |
| 8 | Sin `win_method`, el retiro queda como descalificación | `src/operations/forfeit_match.ts` | `forfeit-06` | 000000, paso 42 |  |
| 9 | Vale 0 como `athlete_id` en el cuerpo | `src/operations/forfeit_match.ts` | no | 000063, paso 65 | `validation-28` |
| 10 | Al deshacer, solo se mira si el rojo ya ganó por puntos | `src/operations/undo_forfeit.ts` | no | 000043, paso 47 | `undo-09` |
| 11 | Se deshace aunque el combate siguiente se haya ganado sin pelear | `src/operations/undo_forfeit.ts` | `undo-06` | 000011, paso 46 |  |
| 12 | Al deshacer, el combate siguiente conserva la inspección del azul | `src/match_progress.ts` | `undo-07` | 000054, paso 30 |  |
| 13 | Un inspector puede deshacer un retiro | `src/operations/undo_forfeit.ts` | `validation-15`, `undo-01` y 7 más | 000000, paso 18 |  |
| 14 | Los rounds salen por id y no por número | `src/match_view.ts` | `bracket-03` | no |  |
| 15 | La inspección del rojo se muestra como la del azul | `src/match_view.ts` | no | 000000, paso 64 | `bracket-06`, `bracket-07` |
| 16 | Sale descalificado quien lo está en otra categoría | `src/match_view.ts` | `bracket-04` | no |  |
| 17 | La llave muestra la fecha de nacimiento del rojo | `src/match_view.ts` | no | 000000, paso 16 | `access-25` |
| 18 | Cualquiera del equipo ve un torneo en preparación | `src/access.ts` | `access-17` | 000005, paso 61 |  |
| 19 | No hay plata si el rival se retiró en la semifinal contra el campeón | `src/medals.ts` | `podium-10` | 000057, paso 27 |  |
| 20 | El bronce va primero a la otra semifinal | `src/medals.ts` | `podium-04`, `podium-05`, `ranking-03` | 000000, paso 70 |  |
| 21 | Un puntaje igual al mínimo de poomsae no alcanza | `src/medals.ts` | `podium-21`, `podium-23` y 2 más | 000038, paso 48 |  |
| 22 | Un campeón que solo ganó por retiros sale como que no peleó | `src/medals.ts` | `podium-10`, `podium-14` | 000006, paso 85 |  |
| 23 | Un torneo terminado no muestra sus resultados | `src/published_results.ts` | no | 000000, paso 119 | `podium-29`, `ranking-13` |
| 24 | En Festival suman solo los que no están descalificados | `src/operations/get_tournament_ranking.ts` | no | no | `ranking-14` |
| 25 | Ganar una llave sin pelear suma como único inscrito | `src/operations/get_tournament_ranking.ts` | `ranking-05` | 000001, paso 48 |  |
| 26 | El empate total se ordena por nombre al revés | `src/operations/get_tournament_ranking.ts` | `ranking-06`, `ranking-07` | 000008, paso 15 |  |
| 27 | No se desempata por platas | `src/operations/get_tournament_ranking.ts` | `ranking-11` | 000066, paso 37 |  |
| 28 | En el instante exacto de la fecha límite no se puede iniciar | `src/operations/start_tournament.ts` | `start-06` | el inicio que repite 12 veces |  |
| 29 | El pesaje se cierra fuera de la transacción, antes de mirar el estado | `src/operations/start_tournament.ts` | no | 000000, paso 3 | `start-17`, `start-18` |
| 30 | El pase directo sale del club con menos gente | `src/draw.ts` | `start-13`, `start-16` y 4 más | 000000, paso 14 |  |
| 31 | Los descalificados no cuentan para que haya llave | `src/operations/start_tournament.ts` | `start-07`, `start-08` y 6 más | 000001, paso 13 |  |
| 32 | Las categorías que ya tenían área no cuentan como carga | `src/area_queues.ts` | `start-13` | 000000, paso 14 |  |
| 33 | Los combates que nacen terminados entran en la cola | `src/area_queues.ts` | `start-07`, `start-08` y 11 más | 000000, paso 14 |  |
| 34 | Hace falta un round más para ganar | `src/match_progress.ts` | `round-12`, `round-13` y 6 más | 000000, paso 26 |  |
| 35 | Una exhibición se gana con 1 round | `src/match_progress.ts` | no | 000021, paso 18 | `round-20` |
| 36 | Las victorias automáticas se revisan de la última ronda a la primera | `src/match_progress.ts` | no | 000001, paso 13 | `draw-14`, `draw-15` |
| 37 | Un usuario inactivo puede entrar | `src/access.ts` | `access-08` | 000000, paso 115 |  |
| 38 | Un usuario del equipo llamado como el administrador puede todo | `src/access.ts` | no | no | `access-28`, `access-29` |
| 39 | Un 401 sale sin `WWW-Authenticate` | `src/api.ts` | no | 000000, paso 1 | `access-30`, `access-31` |
| 40 | El entero más grande permitido se rechaza | `src/validation.ts` | no | no | `validation-29` |

## Lo que las grabaciones no muestran

Para estos errores los casos son la única defensa:

- **4:** un round con empate y número equivocado a la vez.
- **14:** rounds guardados en un orden distinto al de su número.
- **16:** un atleta descalificado en una categoría y visto en la llave de otra.
- **24:** un inscrito descalificado en Festival.
- **38:** un usuario del equipo que se llama como el administrador. También lo prueba `test/access_and_validation.test.ts`.
- **40:** un número igual al máximo permitido.

## Errores cambiados por otros

Se descartaron al armar la lista, porque no cambian ningún resultado posible:

- **Quitar la transacción de `undo_forfeit`:** todas las comprobaciones van antes de guardar. En su lugar va el 29.
- **Contar cualquier combate peleado de la llave, no solo los del campeón, para `without_fight`:** si alguien peleó, su ganador sigue avanzando, y el campeón o es él o tuvo que ganarle. En su lugar va el 22.
