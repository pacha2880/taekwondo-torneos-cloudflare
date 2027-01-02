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
| round-19 | Falta solo el rojo | 400, el mismo texto que round-07 |
| round-20 | Primer round de una llave de exhibición | se guarda y el combate sigue `PENDING` |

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
| forfeit-09 | Falta solo el rojo | 409, el mismo texto que forfeit-04 |
| forfeit-10 | Está `WALKOVER` | 409, el mismo texto que forfeit-03 |
| forfeit-11 | Está `NO_CONTEST` | 409, el mismo texto que forfeit-03 |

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
| undo-09 | El lado que ya tiene los rounds para ganar es el azul | 409, el mismo texto que undo-04 |
| undo-10 | Van 1 a 1 | se deshace |
| undo-11 | Sin área; el siguiente está en la cola del área de su categoría, entre dos de otra llave | queda justo antes de él; él y el de atrás suben uno, y el de adelante no cambia |
| undo-12 | Sin área; el siguiente está en otra área que la de su categoría | queda justo antes de él, en esa área |
| undo-13 | Sin área; los números del área tienen huecos, y detrás del siguiente hay uno terminado | toma el número del siguiente; los dos suben uno y los huecos siguen |
| undo-14 | Una final sin área; su categoría tiene, y ahí el número más alto es de uno terminado | va después de ese número |
| undo-15 | Una final sin área, y su categoría tampoco tiene | al final del área con menos carga; la categoría sigue sin área |
| undo-16 | De exhibición, sin área | al final del área con menos carga |
| undo-17 | Lo mismo que undo-15, y dos áreas tienen igual carga | la de `id` menor |
| undo-18 | De exhibición, sin área, y el siguiente está en una cola | justo antes de él |
| undo-19 | Sin área, y el siguiente tampoco tiene | al final del área de su categoría; el siguiente no cambia |
| undo-20 | Sin área y con un round cargado; su área tiene un pendiente | en la pantalla en vivo sale como el actual, aunque va detrás |
| undo-21 | Lo mismo, y antes en esa cola hay otro en combate | el actual es el otro, como en live-02 |
| undo-22 | Semifinal y final por retiro; se borra su área y se deshacen la final y después la semifinal | las dos en la misma cola, la semifinal primero |
| undo-23 | Tiene área, y el siguiente está en otra | conserva su área y su número, y nadie se mueve |
| undo-24 | Sin área, con la pantalla en vivo abierta; detrás del siguiente hay uno de otra llave | un `area` con los tres números nuevos |

Si todo está bien: vuelve a `PENDING`, con sus rounds, y quedan nulos `winner_id`, `forfeited_athlete_id`, `win_method`, `result_recorded_by` y `finished_at`. En el combate siguiente se vacía el lado que ocupaba el ganador, `phase` vuelve a `PENDING` y las dos inspecciones a 0.

Si el combate tiene área, conserva su área y su número. Si no tiene, porque se borró, vuelve a una cola:

1. Si el combate siguiente está en una cola, justo antes de él: toma su área y su número, y ese combate y los que van detrás, también los terminados, suben uno.
2. Si no, al final de la cola del área de su categoría: el número más alto que haya ahí, más 1.
3. Si su categoría no tiene área, o es una exhibición, al final de la cola del área con menos carga, como una exhibición nueva (`rules/exhibition.md`).

El área de la categoría no cambia.
