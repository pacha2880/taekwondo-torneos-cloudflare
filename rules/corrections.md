# Corregir un resultado ya cargado

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`; cómo se muestra un combate, en `rules/match_view.md`.

Los casos con ★ no coinciden con la API anterior a propósito, y las partidas grabadas no los muestran: si el combate siguiente se había ganado sin pelear, respondía el 409 de que ya se peleó. Pacha decidió el 2026-12-30 que se puede corregir.

## Corregir: `create_match_correction`

Reemplaza el resultado entero de un combate: rounds, motivo y ganador. Responde 200 con el combate.

| Campo | Qué es |
|---|---|
| `round_scores` | obligatorio: hasta 20 rounds, en orden, cada uno con `red_points` y `blue_points`. Se numeran desde 1 |
| `win_method` | `points` si no llega; `withdrawal` o `disqualification` |
| `winner_id` | quien ganó; puede faltar o ser nulo |

Se responde el primer problema de esta lista:

1. No existe: 404 `Combate no encontrado`.
2. El torneo no está en curso: 409 `Solo se puede corregir un combate con el torneo en curso`.
3. No está `FINISHED`, ni `WALKOVER` con `forfeited_athlete_id`: 409 `Solo se corrige un combate con un resultado cargado (no un pase directo, un ganado sin pelear automático ni uno pendiente)`.
4. Pasaron más de `correction_window_minutes` del torneo desde `finished_at`: 409 `Pasó el plazo para corregir este combate`. En el instante exacto todavía se puede.
5. Un round empatado: 422 `El round 2 no puede terminar en empate`, con el número del primero.
6. `winner_id` no es uno de los dos lados: 422 `El ganador no es uno de los dos lados del combate`.
7. Según el motivo:
   - **`points`.** El ganador sale de los rounds. Nadie llega a los rounds para ganar: 422 `Ningún lado llega a 2 rounds ganados`, con el número del combate. Alguien llegó antes del último: 422 `El combate ya estaba decidido antes del último round`. `winner_id` es el otro: 422 `El ganador enviado no es el que sale de los rounds`.
   - **`withdrawal` o `disqualification`.** Falta `winner_id`: 422 ``` Falta el ganador (`winner_id`) ```. El otro lado ya tiene los rounds para ganar: 422 `Los rounds ya le dan la victoria por puntos al otro lado`.
8. Cambia el ganador, y un combate de su camino se peleó: tiene rounds, está `FINISHED`, o está `WALKOVER` con `forfeited_athlete_id`: 409 `El combate siguiente ya se peleó: no se puede cambiar el ganador`.

**El camino** es el combate siguiente y, si ese se ganó sin pelear, automático (`WALKOVER` sin `forfeited_athlete_id`), también el que le sigue, y así hasta uno que no sea automático o hasta la final.

Los rounds para ganar son los de `rules/match.md`. Todos los 422 de esta lista llevan `detail` de texto.

**Qué se guarda.** Se borran los rounds de antes y se crean los nuevos, con `recorded_by` de quien corrige.

| Motivo | `status` | `forfeited_athlete_id` | `result_recorded_by` |
|---|---|---|---|
| `points` | `FINISHED` | nulo | nulo |
| otro, con rounds | `FINISHED` | el que perdió | quien corrige |
| otro, sin rounds | `WALKOVER` | el que perdió | quien corrige |

`finished_at`, el área y el lugar en la cola no cambian: corregir no alarga el plazo.

**Los combates del camino**, solo si cambia el ganador: en cada uno, el nuevo ocupa el lugar del anterior y ese lado queda sin inspeccionar. Los automáticos también los gana el nuevo, y siguen `WALKOVER`. Si la fase era `READY` pasa a `CALLED`; si no, no cambia. El otro lado queda igual.

**La bitácora.** Cada corrección, también la que no cambia nada, guarda en `match_corrections` quién, cuándo y en `previous` el resultado de justo antes: un JSON con `status`, `winner_id`, `win_method`, `forfeited_athlete_id` y `round_scores`, y en cada round `round_number`, `red_points` y `blue_points`. Las listas cerradas van ahí en minúsculas, como en una respuesta.

| Caso | Situación | Resultado |
|---|---|---|
| correct-01 | Cambia el ganador, y la final estaba lista | 200 con todos sus datos; el nuevo pasa al rojo de la final, que vuelve a llamada con solo el azul inspeccionado |
| correct-02 | Gana el mismo con otros puntos, y la final ya tiene un round | 200, y la final no cambia |
| correct-03 | No existe | 404 |
| correct-04 | Torneo finalizado | 409, y no cambia nada |
| correct-05 | Torneo en pesaje | 409, el mismo texto |
| correct-06 | Pendiente | 409, no se corrige |
| correct-07 | Pase directo | 409, igual |
| correct-08 | Ganado sin pelear, automático | 409, igual |
| correct-09 | Sin nadie para pelear | 409, igual |
| correct-10 | Terminó hace 30 minutos justos, con plazo de 30 | 200 |
| correct-11 | Hace 30 minutos y un milisegundo | 409, pasó el plazo |
| correct-12 | Hace 30 minutos, con plazo de 29 | 409, pasó el plazo |
| correct-13 | Hace 4 horas justas, con plazo de 240 | 200, y la hora de fin no cambia |
| correct-14 | El segundo round empatado, y un ganador que no es un lado | 422 `El round 2 no puede terminar en empate` |
| correct-15 | El ganador es de otro combate, y tampoco alcanzan los rounds | 422, no es uno de los dos lados |
| correct-16 | 1 a 1 | 422 `Ningún lado llega a 2 rounds ganados` |
| correct-17 | Por puntos y sin rounds | 422, el mismo texto |
| correct-18 | La categoría se gana con 3, y van 2 | 422 `Ningún lado llega a 3 rounds ganados` |
| correct-19 | Un tercer round, después de 2 a 0 | 422, ya estaba decidido |
| correct-20 | El ganador enviado perdió por rounds | 422, no es el que sale |
| correct-21 | El ganador enviado es el que sale | 200 |
| correct-22 | Por retiro, sin ganador | 422, falta el ganador |
| correct-23 | Por retiro y sin rounds: gana quien había perdido | 200, `walkover`, con el otro como retirado, y pasa a la final |
| correct-24 | Por descalificación, y perdió quien ganó el único round | 200, `finished` |
| correct-25 | Por retiro, y el que pierde ya tenía 2 rounds | 422, los rounds le dan la victoria al otro |
| correct-26 | Por retiro, y el que gana ya tenía 3 rounds | 200: se acepta |
| correct-27 | Era un retiro y pasa a puntos | 200, y se borra quién se había retirado |
| correct-28 | Cambia el ganador, y la final tiene un round | 409, y no cambia nada |
| correct-29 | Cambia el ganador, y la final terminó | 409, igual |
| correct-30 ★ | Cambia el ganador, y la final se había ganado sin pelear | 200: el nuevo gana la final, que sigue `WALKOVER` |
| correct-31 | Se corrige la otra semifinal | el nuevo pasa al azul, y el rojo sigue inspeccionado |
| correct-32 | La final está llamada, con solo el azul inspeccionado | sigue llamada, y el azul inspeccionado |
| correct-33 | La final no fue llamada | sigue sin llamar |
| correct-34 | El mismo resultado, y la final estaba lista | 200; la final sigue lista, y la corrección queda en la bitácora |
| correct-35 | Se vieron los podios, y después se corrigió la final | los podios muestran al nuevo campeón |
| correct-36 | De exhibición, con un round | 422: se gana con 2, aunque la categoría diga 1 |
| correct-37 | La mesa de control | 403, y no cambia nada |
| correct-38 | Sin token | 401, y no cambia nada |
| correct-39 | Un usuario del equipo con rol `ADMIN` | 200, y queda su nombre en los tres lugares |
| correct-40 | Un JSON roto, sin token | 422 `json_invalid` |
| correct-41 | `{}` | 422, falta `round_scores` |
| correct-42 | Un round sin azul y con letras en el rojo, un motivo que no existe y un ganador 0 | 422 con los cuatro errores |
| correct-43 | 21 rounds | 422 `too_long` |
| correct-44 | 20 rounds | pasa el formato: 422, ya estaba decidido |
| correct-45 | Un `id` que no es un número | 422 `int_parsing` |
| correct-46 | Puntos negativos y los dos extremos, ganador nulo y campos de más | 200 |
| correct-47 | Puntos fuera de rango, un round que no es un objeto y motivo nulo | 422 con los tres errores |
| correct-48 | Se miró la pantalla en vivo, y después cambió el ganador | la final muestra al nuevo |
| correct-49 | Por descalificación, y gana alguien de otro combate | 422, no es uno de los dos lados |
| correct-50 | Era un retiro, y se había retirado el otro | 200, sigue `walkover`, al revés |
| correct-51 | Ganado sin pelear, fuera de plazo y con un empate | 409, no se corrige: se mira primero |
| correct-52 | La final terminó, y no alcanzan los rounds | 422: se mira antes que la final |
| correct-53 | La final está llamada, con solo el rojo inspeccionado | sigue llamada, sin nadie inspeccionado |
| correct-54 ★ | Lo mismo que correct-30, y se corrige a retiro | 200: el nuevo gana la final, que sigue sin retirado |
| correct-55 ★ | Se corrige la otra semifinal, y su ganador había ganado la final sin pelear | el nuevo pasa al azul y gana la final |
| correct-56 ★ | Cambia el ganador de cuartos, y la semifinal y la final se habían ganado sin pelear | el nuevo gana las dos |
| correct-57 ★ | La semifinal se había ganado sin pelear, y la final estaba lista | el nuevo gana la semifinal y pasa al azul de la final, que vuelve a llamada con solo el rojo inspeccionado |
| correct-58 | La semifinal se había ganado sin pelear, y la final terminó | 409 `El combate siguiente ya se peleó: no se puede cambiar el ganador`, y no cambia nada |
| correct-59 | Lo mismo, y la final tiene un round | 409, igual |
| correct-60 | Lo mismo, y la final terminó por un retiro sin rounds | 409, igual |
| correct-61 | Cambia el ganador, y la final terminó por un retiro sin rounds | 409, igual |
| correct-62 | Gana el mismo con otros puntos, y la final se había ganado sin pelear | 200, y la final no cambia |
| correct-63 ★ | Se vieron los podios, y después se corrigió como en correct-30 | el oro es del nuevo |
| correct-64 ★ | Se vio el ranking, y después se corrigió como en correct-30 | el oro suma al club del nuevo |
| correct-65 ★ | Con la pantalla en vivo abierta, se corrige como en correct-57 | avisa el área de la final, con el nuevo |

## Ver la bitácora: `list_match_corrections`

Una lista por hora y después por `id`, con `id`, `match_id`, `corrected_by`, `corrected_at` y `previous`. No se mira el estado del torneo. Si el combate no existe: 404 `Combate no encontrado`.

| Caso | Situación | Resultado |
|---|---|---|
| corrections-01 | Se corrigió dos veces: a un retiro, y después a puntos | las dos, cada una con el resultado de justo antes |
| corrections-02 | Nadie lo corrigió | lista vacía |
| corrections-03 | No existe | 404 |
| corrections-04 | La mesa de control | 403 |
| corrections-05 | Sin token | 401 |
| corrections-06 | Torneo finalizado, un usuario del equipo con rol `ADMIN` | 200, con la hora en UTC |
| corrections-07 | La de `id` menor es la última, dos tienen la misma hora y hay una de otro combate | por hora y después por `id`, sin la ajena |
| corrections-08 | Un `id` que no es un número | 422 `int_parsing` |
| corrections-09 | Era una descalificación con un round | `previous` lo dice, con el round |
