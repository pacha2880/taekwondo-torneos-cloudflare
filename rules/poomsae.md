# Poomsae: puntajes, ausentes y clasificación

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`; las medallas, en `rules/medals.md`.

Cada competidor lleva un solo puntaje, de 0 a 10 y con 4 decimales como máximo. Dos competidores de una categoría no pueden tener el mismo: la mesa carga el que salió del desempate.

Las cuatro operaciones que guardan responden primero, en este orden:

1. La inscripción no existe: 404 `Inscripción no encontrada`.
2. Su categoría no es de poomsae: 422 `La inscripción no es de poomsae`, también con el torneo finalizado.
3. El torneo no está `IN_PROGRESS`: 409, con el texto de cada operación.

Ninguna cambia la pantalla en vivo.

## Cargar un puntaje: `record_score`

El cuerpo trae `score`. Después de los tres de arriba, cuyo 409 dice `El puntaje de poomsae solo se carga con el torneo en curso`:

4. Ya tiene ese mismo puntaje: 200 con lo guardado, sin cambiar nada. Un reintento de la mesa es seguro.
5. Ya tiene otro: 409 `El competidor ya tiene puntaje: lo corrige el admin`.
6. Está marcado ausente: 409 `El competidor está marcado ausente: quitá la marca para cargarle puntaje`.
7. Otro de su categoría tiene ese puntaje: 422 con `detail` de texto, `Otro competidor de la categoría ya tiene ese puntaje: cargá el del desempate`.

Guarda el puntaje, quién lo cargó y la hora. Responde 200 con `registration_id`, `score`, `recorded_by`, `recorded_at` y `corrections`, que es la bitácora de más abajo.

| Caso | Situación | Resultado |
|---|---|---|
| score-01 | Sin puntaje | 200, y queda guardado |
| score-02 | El mismo puntaje otra vez, lo manda otro usuario | 200, con quien lo cargó y la hora de antes |
| score-03 | Ya tiene otro | 409, y no cambia |
| score-04 | No existe | 404 |
| score-05 | Inscripción de combate | 422 |
| score-06 | Inscripción de combate, con el torneo finalizado | 422, no 409 |
| score-07 | El mismo puntaje, con el torneo finalizado | 409 |
| score-08 | Torneo en pesaje | 409 |
| score-09 | Marcado ausente | 409, y sigue ausente |
| score-10 | Marcado ausente, y otro tiene ese puntaje | 409: se mira primero que está ausente |
| score-11 | Otro de la categoría tiene ese puntaje | 422 |
| score-12 | Lo tiene uno de otra categoría | 200 |
| score-13 | Otro tiene 7,8351, y se carga 7,835 | 200 |
| score-14 | 0 | 200 |
| score-15 | 10 | 200 |
| score-16 | Un texto con el número y espacios, y campos de más | 200 |
| score-17 | 10,1 | 422 `less_than_equal` |
| score-18 | −0,1 | 422 `greater_than_equal` |
| score-19 | Cinco decimales | 422 `El puntaje tiene que ser un número finito con 4 decimales como máximo` |
| score-20 | `{}` | 422, falta `score` |
| score-21 | Nulo | 422 `float_type` |
| score-22 | Con coma: `7,8` | 422 `float_parsing` |
| score-23 | Un JSON roto, sin token | 422 `json_invalid` |
| score-24 | Un `id` que no es un número | 422 `int_parsing` |
| score-25 | La inspección | 403, y no cambia nada |
| score-26 | Premiación | 403, y no cambia nada |
| score-27 | Sin token | 401, y no cambia nada |
| score-28 | Un usuario del equipo con rol `ADMIN` | 200, y queda su nombre |
| score-29 | Tuvo un puntaje que se borró | 200, con sus correcciones, la más vieja primero |
| score-30 | Se vieron los podios, y después se cargó el puntaje más alto | los podios cambian |
| score-31 | En preparación, la mesa | 409, no 404 |

## Marcar un ausente: `mark_absence`

El cuerpo trae `reason`: `no_show`, no se presentó, o `withdrawn`, se retiró. El 409 del estado dice `El ausente de poomsae solo se marca con el torneo en curso`. Si ya tiene puntaje: 409 `El competidor ya tiene puntaje: el admin lo corrige a nulo primero`.

Responde 200 con `registration_id` y `reason`. Marcar de nuevo cambia el motivo.

| Caso | Situación | Resultado |
|---|---|---|
| absence-01 | Sin puntaje | 200, y queda marcado |
| absence-02 | Ya estaba marcado con el otro motivo | 200, y cambia |
| absence-03 | Ya tiene puntaje | 409, y no se marca |
| absence-04 | No existe | 404 |
| absence-05 | Inscripción de combate | 422, y no se marca |
| absence-06 | Inscripción de combate, con el torneo finalizado | 422, no 409 |
| absence-07 | Torneo finalizado | 409 |
| absence-08 | Torneo en pesaje | 409 |
| absence-09 | Un motivo en mayúsculas | 422 `enum` |
| absence-10 | Motivo nulo | 422 `enum` |
| absence-11 | `{}` | 422, falta `reason` |
| absence-12 | Un JSON roto, sin token | 422 `json_invalid` |
| absence-13 | Un `id` que no es un número | 422 `int_parsing` |
| absence-14 | La inspección | 403, y no se marca |
| absence-15 | Sin token | 401, y no se marca |
| absence-16 | Un usuario del equipo con rol `ADMIN`, `withdrawn` | 200 |
| absence-17 | En preparación, la mesa | 409, no 404 |

## Quitar la marca: `clear_absence`

El 409 del estado dice `El ausente de poomsae solo se quita con el torneo en curso`. Responde 204 sin cuerpo, también si no estaba marcado.

| Caso | Situación | Resultado |
|---|---|---|
| clearabsence-01 | Marcado | 204, y ya no lo está |
| clearabsence-02 | Sin marca | 204 |
| clearabsence-03 | Con puntaje | 204, y el puntaje sigue |
| clearabsence-04 | No existe | 404 |
| clearabsence-05 | Inscripción de combate, con el torneo finalizado | 422 |
| clearabsence-06 | Torneo finalizado | 409, y sigue marcado |
| clearabsence-07 | Torneo en pesaje | 409 |
| clearabsence-08 | Se quita, y después se carga su puntaje | 200 |
| clearabsence-09 | Un `id` que no es un número | 422 `int_parsing` |
| clearabsence-10 | La inspección | 403, y sigue marcado |
| clearabsence-11 | Sin token | 401, y sigue marcado |
| clearabsence-12 | Un usuario del equipo con rol `ADMIN` | 204 |
| clearabsence-13 | En preparación, la mesa | 409, no 404 |

## Corregir un puntaje: `create_poomsae_score_correction`

`score` es obligatorio: el puntaje nuevo, o nulo para borrar el que se cargó a quien no era. El 409 del estado dice `Solo se puede corregir un puntaje con el torneo en curso`. Después:

4. No tiene puntaje: 409 `El competidor no tiene puntaje que corregir`.
5. Pasaron más de `correction_window_minutes` del torneo desde `recorded_at`: 409 `Pasó el plazo para corregir este puntaje`. En el instante exacto todavía se puede.
6. Otro de su categoría tiene ese puntaje: el mismo 422 que al cargar.

Reemplaza el puntaje y anota en `poomsae_score_corrections` quién corrigió, cuándo y el puntaje de justo antes. `recorded_by` y `recorded_at` no cambian: corregir no alarga el plazo. Responde 200 como `record_score`; con nulo, 204 sin cuerpo, y la mesa puede cargar otro, que tiene su propia hora y su propio plazo.

| Caso | Situación | Resultado |
|---|---|---|
| scorecorrect-01 | Otro puntaje | 200 con todos sus datos y su corrección |
| scorecorrect-02 | Nulo, y después se ve la clasificación | queda sin puntaje ni lugar, y el otro sube al 1 |
| scorecorrect-03 | Nulo | 204, y queda anotado el de antes |
| scorecorrect-04 | Nulo, y después la mesa carga otro | 200 con la hora nueva; la corrección sigue en la lista |
| scorecorrect-05 | Se corrige dos veces | 200, con las dos, cada una con el puntaje de justo antes |
| scorecorrect-06 | El mismo puntaje | 200, y queda anotado |
| scorecorrect-07 | Sin puntaje | 409 |
| scorecorrect-08 | Marcado ausente | 409, el mismo texto |
| scorecorrect-09 | No existe | 404 |
| scorecorrect-10 | Inscripción de combate, con el torneo finalizado | 422 |
| scorecorrect-11 | Torneo finalizado | 409, y no cambia |
| scorecorrect-12 | Torneo finalizado, y no tiene puntaje | 409 del estado |
| scorecorrect-13 | Se cargó hace 30 minutos y un milisegundo | 409, pasó el plazo |
| scorecorrect-14 | Lo mismo, con nulo | 409, pasó el plazo |
| scorecorrect-15 | Hace 30 minutos, con plazo de 29 | 409, pasó el plazo |
| scorecorrect-16 | Hace 4 horas justas, con plazo de 240 | 200, y la hora no cambia |
| scorecorrect-17 | Otro de la categoría tiene ese puntaje | 422, y no cambia |
| scorecorrect-18 | Lo mismo, y pasó el plazo | 409: se mira primero el plazo |
| scorecorrect-19 | Lo tiene uno de otra categoría | 200 |
| scorecorrect-20 | `{}` | 422, falta `score` |
| scorecorrect-21 | 10,5 | 422 `less_than_equal` |
| scorecorrect-22 | Un JSON roto, sin token | 422 `json_invalid` |
| scorecorrect-23 | Un `id` que no es un número | 422 `int_parsing` |
| scorecorrect-24 | La mesa de control | 403, y no cambia |
| scorecorrect-25 | Sin token | 401, y no cambia |
| scorecorrect-26 | Un usuario del equipo con rol `ADMIN` | 200: la corrección lleva su nombre, y la carga sigue con el de antes |
| scorecorrect-27 | Se vieron los podios, y después se corrigió | los podios cambian |
| scorecorrect-28 | Se vieron los podios, y después se borró | los podios cambian |
| scorecorrect-29 | En preparación | 409 |

## Ver la bitácora: `list_poomsae_score_corrections`

Una lista por hora y después por `id`, con `corrected_by`, `corrected_at` y `previous_score`. No se mira el estado del torneo ni si es de poomsae. Si la inscripción no existe: 404 `Inscripción no encontrada`.

| Caso | Situación | Resultado |
|---|---|---|
| scorelog-01 | Dos correcciones | las dos, la más vieja primero, con la hora en UTC |
| scorelog-02 | Nadie lo corrigió | lista vacía |
| scorelog-03 | Su puntaje se borró | la corrección sigue |
| scorelog-04 | La de `id` menor es la última, dos tienen la misma hora y hay una de otro competidor | por hora y después por `id`, sin la ajena |
| scorelog-05 | Inscripción de combate | lista vacía |
| scorelog-06 | Torneo finalizado, un usuario del equipo con rol `ADMIN` | 200 |
| scorelog-07 | No existe | 404 |
| scorelog-08 | Un `id` que no es un número | 422 `int_parsing` |
| scorelog-09 | La mesa de control | 403 |
| scorelog-10 | Sin token | 401 |

## Ver la clasificación: `get_poomsae_ranking`

Se ve igual que los inscritos de una categoría (`rules/categories.md`): 404 si no existe o si el torneo está en preparación, y 403 `La lista de inscritos se publica al cerrar las inscripciones`. Un `ADMIN` la ve siempre. Después, si no es de poomsae: 422 `La categoría no es de poomsae`.

Una fila por inscrito, con `registration_id`, `athlete_id`, `name`, `club_name`, `score`, `place` y `absence`:

1. Los que tienen puntaje, de mayor a menor. `place` va desde 1.
2. Los que no tienen puntaje ni marca de ausente, por nombre según [data.md](data.md) y después por el `id` del atleta. `place` nulo.
3. Los ausentes, en el mismo orden y con su motivo en `absence`. `place` nulo.

| Caso | Situación | Resultado |
|---|---|---|
| poomsaeranking-01 | Cuatro puntajes, uno sin cargar y un ausente, sin token | 200, en ese orden y con todos sus datos |
| poomsaeranking-02 | Nadie tiene puntaje, y dos se llaman igual | por nombre, primero las mayúsculas, y después por `id` |
| poomsaeranking-03 | Dos ausentes que por nombre irían antes | van al final, por nombre |
| poomsaeranking-04 | Sin inscritos | lista vacía |
| poomsaeranking-05 | Uno solo, por debajo de todos los mínimos | `place` 1 |
| poomsaeranking-06 | Torneo en pesaje, sin token | 200 |
| poomsaeranking-07 | Torneo finalizado, sin token | 200 |
| poomsaeranking-08 | Inscripciones abiertas, sin token | 403 |
| poomsaeranking-09 | Inscripciones abiertas, la mesa | 403 |
| poomsaeranking-10 | Inscripciones abiertas, un `ADMIN` | 200 |
| poomsaeranking-11 | En preparación, sin token | 404 `Categoría no encontrada` |
| poomsaeranking-12 | En preparación, la mesa | 404 |
| poomsaeranking-13 | En preparación, un `ADMIN` | 200 |
| poomsaeranking-14 | No existe | 404 |
| poomsaeranking-15 | Categoría de combate | 422 |
| poomsaeranking-16 | Categoría de combate, con las inscripciones abiertas y sin token | 403, no 422 |
| poomsaeranking-17 | Token vencido | 401 |
| poomsaeranking-18 | Un `id` que no es un número | 422 `int_parsing` |
| poomsaeranking-19 | Un atleta con CI, fecha de nacimiento, peso y estatura, sin token | no sale ninguno de los cuatro |
| poomsaeranking-20 | La segunda categoría del torneo | solo los suyos |
| poomsaeranking-21 | Inscripciones abiertas, y el plazo vence en este instante | 200: ya cuenta como pesaje |
