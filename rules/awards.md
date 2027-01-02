# Premiación y acta

Quién puede llamar cada operación está en `rules/access.md`; quién lleva cada medalla, en `rules/medals.md`; cómo se muestra un combate, en `rules/match_view.md` y `rules/queues.md`.

Las cuatro operaciones piden que el torneo esté `IN_PROGRESS` o `FINISHED`. Si no: 409 `Los resultados se conocen desde que empieza el torneo`, también en uno en preparación. Primero se mira que exista. Ninguna trae CI, fecha de nacimiento, peso ni estatura, y ninguna cambia la pantalla en vivo.

## El lugar de cada inscrito

`place_min` y `place_max` son el lugar en que quedó; son distintos cuando varios quedaron en el mismo rango. Vale la primera línea que se cumpla:

1. Categoría Festival, o quedó `DISQUALIFIED` o `NO_SHOW` en el pesaje: los dos nulos.
2. Lleva medalla: 1, 2 o 3.
3. Poomsae: el `place` de su clasificación (`rules/poomsae.md`), o nulos si no tiene puntaje. El único inscrito que no lleva medalla no llegó a ningún mínimo: nulos, aunque en la clasificación siga primero.
4. Perdió un combate de su llave, `FINISHED` o `WALKOVER`: el rango de los que pierden en esa ronda. En una llave de 16 es 9–16 en la primera, 5–8 en la segunda y 3–4 en la semifinal. Con la final decidida, quien perdió la semifinal sin llevar medalla queda en 4–4.
5. Si no, nulos: sigue compitiendo.

Las llaves de exhibición no cuentan.

## Ver la premiación: `list_awards`

Una fila por inscripción del torneo. Van por `id` de la categoría, después por `place_min` con los nulos al final, y después por `id` de la inscripción. Cada una trae `registration_id`, `athlete_id`, `athlete_name`, `club_name`, `category_id`, `category_name`, `place_min`, `place_max`, `award_delivered`, `award_delivered_at` y `award_delivered_by`.

En los casos, la llave de 4 es 1 contra 2, y 3 contra 4.

| Caso | Situación | Resultado |
|---|---|---|
| awards-01 | Todo peleado, y el campeón ya recibió su medalla | 200, con todos sus datos: 1, 2, 3 y 4 |
| awards-02 | Falta la final | los dos que perdieron, 3–4; los finalistas, nulos y al final |
| awards-03 | Terminó una semifinal | solo quien la perdió tiene lugar |
| awards-04 | No se peleó nada | todos nulos, por `id` |
| awards-05 | Llave de 8, terminó la primera ronda | cuatro en 5–8 |
| awards-06 | Llave de 8, terminada | 1, 2, 3, 4 y cuatro en 5–8 |
| awards-07 | Llave de 16, terminada | además, ocho en 9–16 |
| awards-08 | Se retiraron los dos que perdieron la semifinal, y ganó el 1 | bronce para el 2, y el 4 en 4–4 |
| awards-09 | Uno se retiró en la semifinal, y falta la final | 3–4 |
| awards-10 | El 1 se retiró en la final | plata para el 1 |
| awards-11 | Los dos de una semifinal quedaron descalificados | el que perdió la otra es plata; los descalificados, nulos |
| awards-12 | El 2 estaba descalificado, y falta la final | nulo, aunque su rival avanzó |
| awards-13 | Lo mismo, con la final peleada | nulo, y al final |
| awards-14 | Llave de 2, peleada | 1 y 2 |
| awards-15 | Llave de 2, con los dos descalificados | nulos |
| awards-16 | Un solo inscrito, habilitado | 1 |
| awards-17 | Un solo inscrito, que no se presentó | nulo |
| awards-18 | Festival | nulos |
| awards-19 | Poomsae, con cinco puntajes y uno sin cargar | de 1 a 5, y el otro nulo |
| awards-20 | Poomsae, uno solo con oro | 1 |
| awards-21 | Poomsae, uno solo con plata | 2 |
| awards-22 | Poomsae, uno solo con bronce | 3 |
| awards-23 | Poomsae, uno solo que no llega a ningún mínimo | nulo, sin medalla |
| awards-24 | Poomsae, un ausente | nulo |
| awards-25 | Tres categorías y una llave de exhibición | por categoría, con el nombre de cada una; la exhibición no aparece |
| awards-26 | Sin inscritos | lista vacía |
| awards-27 | Torneo finalizado | 200 |
| awards-28 | Torneo en pesaje | 409 |
| awards-29 | Inscripciones abiertas | 409 |
| awards-30 | En preparación, la premiación | 409, no 404 |
| awards-31 | No existe | 404 `Torneo no encontrado` |
| awards-32 | Un `id` que no es un número | 422 `int_parsing` |
| awards-33 | La mesa de control | 403 |
| awards-34 | Sin token | 401 |
| awards-35 | Un usuario del equipo con rol `ADMIN` | 200 |
| awards-36 | Un atleta con CI, fecha de nacimiento, peso y estatura | no sale ninguno de los cuatro |
| awards-37 | Falta la final, y un finalista perdió una exhibición | sigue sin lugar |
| awards-38 | Poomsae, uno solo con 1 y mínimos nulos | 1 |
| awards-39 | Poomsae, dos inscritos: uno no llega a ningún mínimo y el otro no tiene puntaje | 1, y el otro nulo |

## Marcar un premio entregado: `mark_award_delivered`

No lleva cuerpo. Responde 200 con la fila de esa inscripción, como en `list_awards`.

1. No existe: 404 `Inscripción no encontrada`.
2. El torneo no empezó: 409.
3. Ya estaba entregado: 200, sin cambiar nada, aunque ya no tenga lugar.
4. Está marcado ausente en poomsae: 409 `Está marcado ausente en poomsae: no tiene lugar`.
5. Tiene puntaje de poomsae y no tiene lugar: 409 `No llegó al puntaje mínimo: no tiene lugar`.
6. No tiene lugar: 409 `Todavía no tiene lugar: sigue compitiendo o quedó descalificado en el pesaje`. En Festival todos reciben, sin lugar.

Guarda la hora y el nombre de quien lo marcó.

| Caso | Situación | Resultado |
|---|---|---|
| deliver-01 | El campeón | 200 con todos sus datos |
| deliver-02 | Ya estaba entregado, y lo marca otro | 200, con la hora y el nombre de antes |
| deliver-03 | Espera la final | 409 |
| deliver-04 | Perdió la semifinal, y falta la final | 200, 3–4 |
| deliver-05 | Descalificado en el pesaje | 409, el mismo texto |
| deliver-06 | Festival | 200, sin lugar |
| deliver-07 | Poomsae, cuarto | 200 |
| deliver-08 | Poomsae, sin puntaje | 409 |
| deliver-09 | Poomsae, marcado ausente | 409, con su texto |
| deliver-10 | Ya estaba entregado, y ya no tiene lugar | 200, sin cambiar nada |
| deliver-11 | Torneo finalizado | 200 |
| deliver-12 | Torneo en pesaje | 409 |
| deliver-13 | No existe | 404 |
| deliver-14 | Un `id` que no es un número | 422 `int_parsing` |
| deliver-15 | La mesa de control | 403, y no cambia nada |
| deliver-16 | Sin token | 401, y no cambia nada |
| deliver-17 | Un usuario del equipo con rol `ADMIN` | 200, con su nombre |
| deliver-18 | Se desmarca, y otro lo marca de nuevo | la hora y el nombre nuevos |
| deliver-19 | Pierde su último round, y se le entrega | 200, lugar 2 |
| deliver-20 | En preparación, la premiación | 409, no 404 |
| deliver-21 | Poomsae, uno solo que no llega a ningún mínimo | 409, con su texto |
| deliver-22 | Lo mismo, y ya estaba entregado | 200, sin lugar y sin cambiar nada |
| deliver-23 | Poomsae, uno solo sin puntaje | 409 `Todavía no tiene lugar…` |

## Desmarcar: `unmark_award_delivered`

Mismos 404 y 409 del estado. Borra la hora y el nombre. Responde 200 con la fila, también si no estaba marcado o si no tiene lugar.

| Caso | Situación | Resultado |
|---|---|---|
| undeliver-01 | Entregado | 200, con todos sus datos y sin la entrega |
| undeliver-02 | No estaba entregado | 200 |
| undeliver-03 | Entregado, y ya no tiene lugar | 200 |
| undeliver-04 | Torneo finalizado | 200 |
| undeliver-05 | Torneo en pesaje | 409, y no cambia nada |
| undeliver-06 | No existe | 404 |
| undeliver-07 | Un `id` que no es un número | 422 `int_parsing` |
| undeliver-08 | La mesa de control | 403, y no cambia nada |
| undeliver-09 | Sin token | 401, y no cambia nada |
| undeliver-10 | Un usuario del equipo con rol `ADMIN` | 200 |
| undeliver-11 | En preparación, la premiación | 409, no 404 |
| undeliver-12 | Poomsae, uno solo que no llega a ningún mínimo, entregado | 200, sin lugar y sin la entrega |

## Ver el acta: `get_scoresheet`

Los datos para imprimir el acta de una categoría: `tournament_name`, `tournament_date`, `tournament_location`, `category_id`, `category_name`, `area_name` (la de la categoría, o nulo), `matches` y `places`.

- **`matches`:** todos los combates de su llave por ronda y después por `slot`, también los pases directos. Cada uno con los campos de `get_area_queue`, y la misma hora estimada. Si el combate no tiene área, `area_name`, `area_color` y `estimated_start_at` son nulos. Sin llave, lista vacía.
- **`places`:** las filas de `list_awards` de esa categoría.

Si no existe: 404 `Categoría no encontrada`. Después el 409 del estado, y si es de poomsae: 422 `El acta es de combates: la de poomsae todavía no está disponible`.

| Caso | Situación | Resultado |
|---|---|---|
| scoresheet-01 | Llave de 4 terminada; la categoría está en el área 2 y sus combates en la 1 | 200 con todos sus datos |
| scoresheet-02 | Los `id` de los combates van al revés | por ronda y después por `slot` |
| scoresheet-03 | Un solo inscrito, y sin área | sin combates y con su lugar |
| scoresheet-04 | Festival | sin combates, y cada inscrito con lugar nulo |
| scoresheet-05 | Sin inscritos | las dos listas vacías |
| scoresheet-06 | Un retiro, uno en combate y la final por jugar | los tres, con la hora estimada de los que faltan |
| scoresheet-07 | Torneo finalizado | 200 |
| scoresheet-08 | Categoría de poomsae | 422 |
| scoresheet-09 | Categoría de poomsae, con el torneo en pesaje | 409, no 422 |
| scoresheet-10 | En preparación, la mesa | 409, no 404 |
| scoresheet-11 | No existe | 404 |
| scoresheet-12 | Un `id` que no es un número | 422 `int_parsing` |
| scoresheet-13 | Premiación | 200 |
| scoresheet-14 | Un usuario del equipo con rol `ADMIN` | 200 |
| scoresheet-15 | El pesaje | 403 |
| scoresheet-16 | Sin token | 401 |
| scoresheet-17 | Atletas con CI, fecha de nacimiento, peso y estatura | no sale ninguno de los cuatro |
| scoresheet-18 | Un pase directo, sin área | sale primero, con los tres datos nulos |
