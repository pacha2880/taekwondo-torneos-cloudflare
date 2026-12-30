# La pantalla en vivo

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md`. Cada combate sale con los mismos campos que en la cola: `rules/queues.md`.

Los casos con ★ no coinciden con la API anterior a propósito. Las partidas grabadas no pasan por ahí.

## La foto: `get_live_board`

Trae `tournament_id`, `tournament_name`, `status` y `areas`, por `id`. Cada área tiene `id`, `name`, `color` y:

- `current_match`: el primero de la cola que está en combate (`PENDING` y con rounds), o nulo.
- `next_matches`: los demás `PENDING` del área, por `queue_position` y después por `id`. Si hay otro en combate, va aquí, en su lugar.

Los terminados no salen, pero cuentan para la hora estimada. `status` es el de este momento: si ya venció la fecha límite de inscripción, `weigh_in`.

**La marca.** La respuesta lleva `Cache-Control: no-cache` y una cabecera `ETag`, un texto entre comillas que depende solo de lo que se muestra: si la foto vuelve a ser igual, la marca también, aunque la base se haya dormido en el medio. Si `If-None-Match` contiene esa marca en cualquier parte, la respuesta es 304 sin cuerpo, con las dos cabeceras. Primero se mira que el torneo se pueda ver.

El torneo no existe, o está en preparación y no lo pide un `ADMIN`: 404 `Torneo no encontrado`.

| Caso | Situación | Resultado |
|---|---|---|
| live-01 | Uno en combate, uno listo, uno terminado y uno que espera rivales en otra área, sin token | 200 con todos los datos |
| live-02 | Dos en combate en la misma área | el primero de la cola es el actual; el otro queda en su lugar entre los siguientes |
| live-03 | Los números no siguen el orden de los `id`, y dos se repiten | por número y después por `id` |
| live-04 | Terminados de cada clase, un pendiente y otro pendiente sin área | solo el pendiente con área |
| live-05 | El torneo no tiene áreas | `areas` vacía |
| live-06 | Los nombres de las áreas no siguen el orden de los `id` | por `id` |
| live-07 | Con inscripciones abiertas, un milisegundo antes de la fecha límite | `registration_open`, y las áreas sin combates |
| live-08 | Justo en la fecha límite | `weigh_in` |
| live-09 ★ | Alguien la miró antes de la fecha límite y la pide de nuevo al vencer, sin otro cambio | 200 con `weigh_in` |
| live-10 | Finalizado | 200, sin combates |
| live-11 | De exhibición | con el nombre de la llave, sin categoría, 2 rounds para ganar y nadie descalificado |
| live-12 | Se mira un torneo y después otro | cada uno con lo suyo |
| live-13 | Duran 7 minutos | horas estimadas cada 7 minutos |
| live-14 | Sin hora de inicio | hora estimada nula |
| live-15 | Un atleta que no se presentó al pesaje, y otro descalificado en otra categoría | solo el primero sale descalificado |
| live-16 | Atletas con CI, fecha de nacimiento, peso y estatura, sin token | no sale ninguno de los cuatro |
| live-17 | Se miró, y después se cargó un round | sale el round |
| live-18 | Lo mismo, con la marca de antes | 200 con lo nuevo |
| live-19 | Con la marca, sin cambios | 304 sin cuerpo |
| live-20 | Con la marca, tras un cambio que no se ve, como un club nuevo | 304 |
| live-21 | Con la marca, tras llamar un combate y deshacerlo | 304: volvió a ser igual |
| live-22 | La marca llega en una lista y con `W/` delante | 304 |
| live-23 | Otra marca | 200 |
| live-24 | `If-None-Match: *` | 200 |
| live-25 | No existe | 404 `Torneo no encontrado` |
| live-26 | En preparación, sin token, con la marca que vio un `ADMIN` | 404 `Torneo no encontrado` |
| live-27 | En preparación, la mesa | 404 `Torneo no encontrado` |
| live-28 | En preparación, un `ADMIN` | 200 |
| live-29 | Token vencido | 401 con su cabecera |
| live-30 | Un `id` que no es un número | 422 `int_parsing` |
| live-31 | Se miró, y después cambió el nombre del torneo | sale el nuevo |
| live-32 | La miró un `ADMIN` en preparación, y se abrieron las inscripciones | 200 sin token |
| live-33 | Se miró, cambió el nombre de un atleta y después se llamó un combate de otra llave | salen las dos cosas |

## Los cambios al momento: `stream_live_board`

Una respuesta que queda abierta, con `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache` y `X-Accel-Buffering: no`. Quién puede abrirla se mira igual que en la foto, y una sola vez, al abrir.

Lo que llega, siempre terminado en una línea vacía:

1. Al abrir, `retry: 3000` y un `snapshot` con la foto.
2. Después de cada cambio guardado que se vea en la foto:
   - Si cambió el nombre o el estado del torneo, o qué áreas hay, su nombre o su color: un solo `snapshot`.
   - Si no, un `area` por cada área que cambió, por `id`, con el área entera como en la foto.
3. Un cambio que no se ve en la foto de ese torneo no manda nada, y un pedido rechazado tampoco.
4. A los 15 segundos de lo último que se mandó, `: ping`.
5. A los 30 minutos de abierta, se cierra sin mandar nada.

Cada mensaje es `event: <nombre>` y, en la línea siguiente, `data: <JSON en una línea>`. Lo que llega dice cómo quedó todo, no qué cambió: a quien se atrasó en leer le basta con lo último, sin los pasos del medio. Que el torneo pase a pesaje solo por la hora no manda nada: sale con el próximo cambio.

| Caso | Situación | Resultado |
|---|---|---|
| stream-01 | Se abre con uno en combate, sin token | 200 con sus cabeceras, `retry` y la foto |
| stream-02 | Se carga un round | `area`, con el combate como actual |
| stream-03 | El round termina el combate, y el ganador pasa a otro que está en otra área | dos `area`, por `id` |
| stream-04 | Se llama, se inspecciona y se deshace | un `area` cada vez |
| stream-05 | Un retiro, y se deshace | un `area` cada vez |
| stream-06 | Se crea un club, alguien mira la foto y después se llama un combate | nada, nada y un `area` |
| stream-07 | Cambios en otro torneo | nada |
| stream-08 | Cambia el nombre de un área y el color de otra | un `snapshot` cada vez, y ningún `area` |
| stream-09 | Se crea un área y se borra otra | un `snapshot` cada vez |
| stream-10 | Cambia el nombre del torneo, y después el lugar | un `snapshot`, y nada |
| stream-11 | Se inicia el torneo | un solo `snapshot`, con las colas |
| stream-12 | Un combate pasa a otra área | dos `area` |
| stream-13 | Se reordena una cola, y una categoría pasa a otra área | un `area`, y dos |
| stream-14 | Cambia el nombre de un atleta, y el de un club | el `area` donde se ve |
| stream-15 | Termina el primero de la cola | un `area`, con las horas estimadas nuevas |
| stream-16 | Termina el único combate del área | un `area` vacía |
| stream-17 | 30 segundos sin cambios | un `: ping` a los 15 y otro a los 30, y nada antes |
| stream-18 | Un cambio a los 10 segundos | el `: ping` sale a los 25 |
| stream-19 ★ | A los 10 segundos, un cambio que no se ve | el `: ping` sale igual a los 15 |
| stream-20 | 30 minutos | 119 `: ping`, y se cierra |
| stream-21 | Se miró la foto, se cargó un round y después se abre | llega lo nuevo |
| stream-22 | En preparación, un `ADMIN` | 200 |
| stream-23 | En preparación, sin token | 404 `Torneo no encontrado` |
| stream-24 | En preparación, la mesa | 404 `Torneo no encontrado` |
| stream-25 | No existe | 404 `Torneo no encontrado` |
| stream-26 | Token vencido | 401 con su cabecera |
| stream-27 ★ | Un `id` que no es un número | 422 `int_parsing`, una sola vez |
| stream-28 | Atletas con datos privados, sin token | no sale ninguno, ni al abrir ni después |
| stream-29 | Dos en combate, y el actual termina por retiro | un `area`, con el otro como actual |
| stream-30 | Un cambio un segundo antes de los 30 minutos | llega, y se cierra a los 30 minutos igual |
| stream-31 | Se mira el segundo de dos torneos, y cambia uno y después el otro | solo llega el cambio del segundo |
| stream-32 | Vence la fecha límite de inscripción, alguien pide la foto y después se crea un club | nada, y un `snapshot` con `weigh_in` |

La API anterior se aparta en tres cosas:

- live-09: seguía mostrando el estado de antes hasta que alguien guardara algo.
- stream-19: contaba los 15 segundos desde el último cambio guardado, aunque no se viera. Con mucha carga de datos la conexión podía quedar muda, que es lo que el `: ping` evita.
- stream-27: repetía el mismo error dos veces.
