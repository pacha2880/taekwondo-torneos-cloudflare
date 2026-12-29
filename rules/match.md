# Combate: rounds, retiros y avance

## Palabras

- **Terminado:** `status` es `BYE`, `FINISHED`, `WALKOVER` o `NO_CONTEST`.
- **Sin empezar:** `status` es `PENDING` y no tiene rounds.
- **Rounds para ganar:** `rounds_to_win` de la categoría. Una llave de exhibición no tiene categoría (`category_id` nulo) y se gana con 2.

El torneo de un combate sale de `brackets.tournament_id`.

## Avance

Cuando un combate tiene ganador, su atleta ocupa su lugar en el siguiente: rojo si `slot` es par, azul si es impar.

**Victorias automáticas.** Después de cada resultado se revisa la llave, de la primera ronda a la última. Un combate `PENDING` cuyos combates de origen terminaron todos:

| Llegaron | Queda |
|---|---|
| Dos atletas | sigue `PENDING` |
| Uno | `WALKOVER`, gana ese y avanza |
| Ninguno | `NO_CONTEST`, sin ganador |

Una victoria automática deja nulos `finished_at`, `win_method`, `forfeited_athlete_id` y `result_recorded_by`. El área y el lugar en la cola no cambian nunca al terminar un combate.

## Cargar un round: `create_round_score`

Se responde el primer problema de esta lista:

| Caso | Situación | Resultado |
|---|---|---|
| round-01 | El combate no existe | 404 `Combate no encontrado` |
| round-02 | El torneo no está `IN_PROGRESS` | 409 `Solo se pueden cargar resultados con el torneo en curso` |
| round-03 | El combate está `FINISHED` | 409 `El combate ya está finalizado` |
| round-04 | Está `WALKOVER` | 409 `Este combate no se pelea (pase directo, ganado sin pelear o sin combate): no admite rounds` |
| round-05 | Está `BYE` | 409, el mismo texto |
| round-06 | Está `NO_CONTEST` | 409, el mismo texto |
| round-07 | Falta un atleta | 400 `El combate todavía no tiene ambos atletas definidos` |
| round-08 | Se repite el último `round_number` | 409 `El round que sigue es el 2, no el 1; recargá el combate`, con los números del caso |
| round-09 | Se saltea un `round_number` | 409, el mismo texto |
| round-10 | Puntos iguales | 422 `Un round no puede terminar en empate` |

Si todo está bien, se guarda el round con `round_winner_id` (el lado con más puntos) y `recorded_by` (el usuario). Responde 201 con el round.

Cuando un lado llega a los rounds para ganar: `FINISHED`, `win_method` `POINTS`, `finished_at` con la hora actual, ese lado gana y avanza, y se aplican las victorias automáticas. `result_recorded_by` queda nulo.

| Caso | Situación | Resultado |
|---|---|---|
| round-11 | Primer round de un combate a 2 | se guarda y el combate sigue `PENDING` |
| round-12 | El rojo gana su segundo round en el `slot` 0 | gana y pasa al rojo del siguiente |
| round-13 | 1 a 1, y el azul gana el tercero | gana el azul |
| round-14 | Se decide el combate del `slot` 1 | el ganador pasa al azul del siguiente |
| round-15 | La categoría se gana con 1 round | el primero decide |
| round-16 | Llave de exhibición | se gana con 2 |
| round-17 | El otro origen de la final quedó `NO_CONTEST` | el ganador es campeón con `WALKOVER` |
| round-18 | El otro origen ya tiene ganador | la final queda `PENDING` con los dos |

## Registrar un retiro: `forfeit_match`

`athlete_id` es quien se va. `win_method` es `withdrawal` si no se envía, o `disqualification`. Con `points`, 422 de tipo `value_error` y texto `Un retiro o una descalificación no es una victoria por puntos`.

| Caso | Situación | Resultado |
|---|---|---|
| forfeit-01 | El combate no existe | 404 `Combate no encontrado` |
| forfeit-02 | El torneo no está `IN_PROGRESS` | 409 `Solo se puede registrar un retiro con el torneo en curso` |
| forfeit-03 | El combate no está `PENDING` | 409 `Solo se puede registrar el retiro en un combate pendiente` |
| forfeit-04 | Falta un atleta | 409 `El combate todavía no tiene ambos atletas definidos` |
| forfeit-05 | `athlete_id` no es uno de los dos lados | 422 con `detail` de texto: `El atleta no es uno de los dos lados del combate` |
| forfeit-06 | Sin rounds cargados | `WALKOVER`, gana el otro y avanza |
| forfeit-07 | Con rounds cargados, por `disqualification` | `FINISHED`, gana el otro y los rounds quedan |
| forfeit-08 | El otro origen de la final quedó `NO_CONTEST` | quien no se fue es campeón con `WALKOVER` |

Un retiro válido guarda `forfeited_athlete_id`, `win_method`, `finished_at` y `result_recorded_by` en el combate. Después se aplican las victorias automáticas.

## Deshacer un retiro: `undo_forfeit`

| Caso | Situación | Resultado |
|---|---|---|
| undo-01 | El combate no existe | 404 `Combate no encontrado` |
| undo-02 | El torneo no está `IN_PROGRESS` | 409 `Solo se puede deshacer un retiro con el torneo en curso` |
| undo-03 | No tiene `forfeited_athlete_id` | 409 `Este combate no tiene un retiro para deshacer` |
| undo-04 | Un lado ya tiene los rounds para ganar | 409 `Los rounds cargados ya le dan la victoria por puntos a un lado: no hay un retiro para deshacer` |
| undo-05 | El combate siguiente ya tiene rounds | 409 `El ganador ya avanzó y su siguiente combate ya se resolvió o tiene rounds: no se puede deshacer el retiro` |
| undo-06 | El combate siguiente ya terminó, aunque fuera automático | 409, el mismo texto |
| undo-07 | El siguiente está sin empezar, pero llamado e inspeccionado | se deshace, y el siguiente pierde ese lado, el llamado y las dos inspecciones |
| undo-08 | Retiro con un round cargado | se deshace y el round queda |

Si todo está bien: vuelve a `PENDING`, con sus rounds, y quedan nulos `winner_id`, `forfeited_athlete_id`, `win_method`, `result_recorded_by` y `finished_at`. En el combate siguiente se vacía el lado que ocupaba el ganador, `phase` vuelve a `PENDING` y las dos inspecciones a 0.

## Cómo se muestra un combate

`forfeit_match`, `undo_forfeit` y `get_bracket` muestran el combate con esta forma:

- `round_scores`: los rounds por `round_number`.
- `in_combat`: `PENDING` con al menos un round.
- `phase`: nulo si el combate terminó; si no, lo guardado.
- Los nombres del rojo, del azul y del ganador, nulos si no hay atleta.
- `athlete_red_disqualified` y `athlete_blue_disqualified`: si la inscripción de ese atleta **en esa categoría** está `DISQUALIFIED` o `NO_SHOW`. En exhibición, siempre `false`.
- `result_recorded_by` y `recorded_by` nunca se muestran.

## Ver una llave: `get_bracket`

| Caso | Situación | Resultado |
|---|---|---|
| bracket-01 | La categoría no existe | 404 `Categoría no encontrada` |
| bracket-02 | Todavía no tiene llave | 404 `Esta categoría todavía no tiene una llave` |
| bracket-03 | Con llave | 200, con los combates por id y sus rounds en orden |
| bracket-04 | Un atleta descalificado en esta categoría y otro descalificado en otra | solo el primero sale descalificado |
| bracket-05 | Un combate terminó con fracciones de segundo | `finished_at` con seis decimales |
