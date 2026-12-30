# La cola de cada área

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`; cómo se muestra un combate, en `rules/match_view.md`; cómo se llena la cola al iniciar, en `rules/start.md`.

Todo combate en una cola tiene `area_id` y `queue_position`. Ahí siguen los terminados. **Pendiente**, en este archivo, es un combate `PENDING` sin rounds; con rounds está **en combate**.

## Ver la cola: `get_area_queue`

Una lista con todos los combates del área por `queue_position` y después por `id`. Cada uno tiene lo de `rules/match_view.md` y además:

| Campo | Qué es |
|---|---|
| `bracket_id` | su llave |
| `category_id` | nulo en una de exhibición |
| `bracket_name` | el nombre completo de la categoría, o el de la llave de exhibición |
| `bracket_rounds` | cuántas rondas tiene la llave: 1 si es de 2, 2 si es de 4, 3 si es de 8 |
| `rounds_to_win` | el de la categoría; 2 en exhibición |
| `athlete_red_club_name`, `athlete_blue_club_name` | nulos si no hay atleta |
| `area_name`, `area_color` | los del área |
| `estimated_start_at` | la hora estimada, en UTC |

**La hora estimada** es nula si el torneo no tiene `matches_start_at` o si el combate ya terminó. Si no, se parte de la hora en que terminó el último del área, `finished_at` más alto, aunque sea antes de `matches_start_at`; si ninguno la tiene, se parte de `matches_start_at`. A eso se suma `match_duration_minutes` por cada combate sin terminar que va antes en la cola, también el que está en combate.

| Caso | Situación | Resultado |
|---|---|---|
| queue-01 | Un terminado y uno listo, sin token; el listo tiene `id` menor | 200, por número y con todos sus datos |
| queue-02 | Un área sin combates | lista vacía |
| queue-03 | No existe | 404 `Área no encontrada` |
| queue-04 | De un torneo en preparación, sin token | 404, el mismo texto |
| queue-05 | Lo mismo, la mesa | 404, el mismo texto |
| queue-06 | Lo mismo, un `ADMIN` | 200 |
| queue-07 | Token vencido | 401 `El token venció; inicia sesión de nuevo` |
| queue-08 | De exhibición | sin categoría, con el nombre de la llave, 2 rounds para ganar y nadie descalificado |
| queue-09 | Llaves de 2, de 4 y de 8, con 1 y 3 rounds para ganar | 1, 2 y 3 rondas, y lo que diga cada categoría |
| queue-10 | Un atleta descalificado en esta categoría y otro en otra | solo el primero sale descalificado |
| queue-11 | Espera a sus dos rivales | sin nombres ni clubes, y con hora estimada |
| queue-12 | El torneo no tiene hora de inicio, y ya terminó un combate | todas las horas estimadas nulas |
| queue-13 | Ninguno terminó, y duran 7 minutos | la hora de inicio, 7 y 14 minutos después |
| queue-14 | Terminaron dos; el que terminó último va antes en la cola | se parte de la hora más alta |
| queue-15 | El único terminado acabó antes de la hora de inicio | se parte de cuando acabó |
| queue-16 | Uno en combate y dos pendientes | el que está en combate tiene hora, y cuenta para los demás |
| queue-17 | Un terminado entre dos pendientes | no suma duración |
| queue-18 | Un ganado sin pelear, sin `finished_at` | se parte de la hora de inicio |
| queue-19 | En otra área terminó uno más tarde | no cuenta |
| queue-20 | Terminó con fracciones de segundo | la hora estimada las conserva, con seis decimales |
| queue-21 | La hora estimada pasa de medianoche | sale con la fecha siguiente |
| queue-22 | Torneo finalizado, sin token | 200 |
| queue-23 | Un `id` que no es un número | 422 `int_parsing` |
| queue-24 | Atletas con CI, fecha de nacimiento, peso y estatura, sin token | no sale ninguno de los cuatro |
| queue-25 | Uno en combate, con dos rounds | los rounds en orden, e `in_combat` `true` |
| queue-26 | Dos combates con el mismo número | primero el de `id` menor |
| queue-27 | La hora de inicio tiene microsegundos | la hora estimada los conserva |
| queue-28 | El último en terminar fue por retiro, sin rounds | se parte de esa hora |

## Reordenar la cola: `reorder_area_queue`

`match_ids` trae los pendientes del área en el orden nuevo. Los que no son pendientes conservan su número; los pendientes ocupan los números que ya tenían entre todos, en el orden que llega. Responde 200 con la cola, igual que `get_area_queue`.

1. El área no existe: 404 `Área no encontrada`.
2. El torneo no está en curso: 409 `La cola solo se mueve y se reordena con el torneo en curso`.
3. La lista no trae exactamente los pendientes: 422 ``` `match_ids` tiene que ser exactamente los combates pendientes del área, sin rounds ```, y no cambia nada.

Un id repetido es un error de formato: `value_error`, `Un combate no puede repetirse en la cola`. Se admiten hasta 1000.

| Caso | Situación | Resultado |
|---|---|---|
| reorder-01 | Tres pendientes, al revés | 200 con la cola nueva |
| reorder-02 | El mismo orden | 200 y no cambia nada |
| reorder-03 | Un terminado en el número 1 y uno en combate en el 3 | los dos se quedan; los pendientes ocupan 2, 4 y 5 |
| reorder-04 | Falta uno | 422, y no cambia nada |
| reorder-05 | Sobra uno de otra área | 422 |
| reorder-06 | Sobra un terminado | 422 |
| reorder-07 | Sobra uno en combate | 422 |
| reorder-08 | Sobra uno que no existe | 422 |
| reorder-09 | Uno repetido | 422 `value_error` |
| reorder-10 | Lista vacía, con pendientes | 422, el texto 3 |
| reorder-11 | Lista vacía, sin pendientes | 200 |
| reorder-12 | En preparación | 409 |
| reorder-13 | En pesaje | 409 |
| reorder-14 | Finalizado, y la lista está mal | 409 |
| reorder-15 | No existe | 404 `Área no encontrada` |
| reorder-16 | `{}` | 422 `missing` |
| reorder-17 | `null` | 422 `list_type` |
| reorder-18 | 1001 ids | 422 `too_long`, `Puede tener hasta 1000 elementos` |
| reorder-19 | Un 0 y un texto, y otro repetido | 422 con los dos primeros, cada uno con su posición |
| reorder-20 | Los números tienen huecos: 2, 5 y 9 | se usan esos tres |
| reorder-21 | Uno llamado | conserva la fase y las marcas |
| reorder-22 | La mesa | 403 `No tienes permiso para esta acción`, y no cambia nada |
| reorder-23 | Sin token | 401 `No autenticado: falta el token de acceso`, y no cambia nada |
| reorder-24 | Un usuario del equipo con rol `ADMIN` | 200 |
| reorder-25 | Un JSON roto, sin token | 422 `json_invalid` |
| reorder-26 | Los ids llegan como textos | 200 |
| reorder-27 | Con hora de inicio | las horas estimadas ya son las del orden nuevo |
| reorder-28 | La cantidad es la justa, pero uno es de otra área | 422, el texto 3 |

## Mover un combate a otra área: `move_match_to_area`

El combate pasa al final de la cola de `area_id`: el número más alto que haya ahí, más 1. El área que deja se vuelve a numerar desde 1, con los terminados incluidos; la que lo recibe, no. Si es la misma área, primero se numera sin él y después pasa al final. Conserva la fase y las marcas de inspección. El área de su categoría no cambia. Responde 200 con el combate, como en `rules/match_view.md`.

1. El combate no existe: 404 `Combate no encontrado`.
2. El torneo no está en curso: 409 `La cola solo se mueve y se reordena con el torneo en curso`.
3. El área no existe o es de otro torneo: 422 `El área no existe en este torneo`.
4. El combate no está en ninguna cola, está en combate o terminó: 409 `Solo se puede mover un combate pendiente de la cola, sin rounds cargados`.

| Caso | Situación | Resultado |
|---|---|---|
| move-01 | El primero de tres, a un área con dos | 200 con todos sus datos; queda tercero allí, y los que deja son 1 y 2 |
| move-02 | A su misma área | pasa al final |
| move-03 | El último, a su misma área | 200 y no cambia nada |
| move-04 | A un área vacía | es el número 1 |
| move-05 | Uno listo | conserva la fase y las marcas |
| move-06 | En combate | 409, y no cambia nada |
| move-07 | Terminado | 409 |
| move-08 | Un pase directo | 409 |
| move-09 | En preparación | 409, el texto 2 |
| move-10 | Finalizado, y el área no existe | 409, el texto 2 |
| move-11 | El área no existe | 422, y no cambia nada |
| move-12 | El área es de otro torneo | 422 |
| move-13 | En combate, y el área no existe | 422 |
| move-14 | El combate no existe, y el área tampoco | 404 `Combate no encontrado` |
| move-15 | Espera a sus rivales | 200 |
| move-16 | De exhibición | 200 |
| move-17 | Los números tienen huecos en las dos áreas | la que lo recibe conserva los suyos y él va después del más alto; la otra queda sin huecos |
| move-18 | Su categoría tiene área | la categoría no cambia |
| move-19 | `{}` | 422 `missing` |
| move-20 | Área 0 | 422 `greater_than_equal`, `Tiene que ser 1 o más` |
| move-21 | La mesa | 403 `No tienes permiso para esta acción`, y no cambia nada |
| move-22 | Sin token | 401 `No autenticado: falta el token de acceso`, y no cambia nada |
| move-23 | Un usuario del equipo con rol `ADMIN` | 200 |
| move-24 | Un JSON roto, sin token | 422 `json_invalid` |
| move-25 | La cola que deja tiene un terminado y uno en combate | también se vuelven a numerar |
| move-26 | Pendiente, pero sin área | 409, el texto 4 |
