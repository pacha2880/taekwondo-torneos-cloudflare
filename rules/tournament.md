# Torneo: crear, ver, editar y mover de estado

Quién puede llamar cada operación está en `rules/access.md`; los estados, en `rules/start.md`; cómo se leen fechas, horas y números, en `rules/dates_and_numbers.md`; la estructura con la que nace, en `rules/structure.md`.

## Sus datos

`id`, `name`, `date`, `location`, `status`, `registration_deadline`, `matches_start_at`, `match_duration_minutes`, `correction_window_minutes`, `points_gold`, `points_silver`, `points_bronze`, `points_without_fight` y `points_festival`. `closing_emails_queued_at` no sale.

`status` es el estado de ahora: un torneo guardado como `REGISTRATION_OPEN` sale `weigh_in` desde el instante exacto de `registration_deadline`. Ningún otro estado depende de la hora.

## Ver los torneos: `list_tournaments`

Una lista del más reciente al más antiguo por `date`; con la misma fecha, primero el `id` menor. Quien no es `ADMIN` no ve los que están en preparación.

| Caso | Situación | Resultado |
|---|---|---|
| tournaments-01 | Un `ADMIN` | todos, también los que están en preparación, por fecha |
| tournaments-02 | Sin token | todos menos los que están en preparación |
| tournaments-03 | La mesa | igual que sin token |
| tournaments-04 | Dos con la misma fecha | primero el de `id` menor |
| tournaments-05 | No hay ninguno | lista vacía |
| tournaments-06 | Solo hay uno en preparación, sin token | lista vacía |
| tournaments-07 | Token vencido | 401 `El token venció; inicia sesión de nuevo` |
| tournaments-08 | Uno con las inscripciones abiertas y la fecha límite vencida | sale `weigh_in` |

## Ver un torneo: `get_tournament`

| Caso | Situación | Resultado |
|---|---|---|
| tournament-01 | Un torneo en curso, sin token | 200 con todos sus datos |
| tournament-02 | No existe | 404 `Torneo no encontrado` |
| tournament-03 | En preparación, sin token | 404, el mismo texto |
| tournament-04 | En preparación, la mesa | 404, el mismo texto |
| tournament-05 | En preparación, un `ADMIN` | 200 |
| tournament-06 | Inscripciones abiertas, en el instante exacto de la fecha límite | `weigh_in` |
| tournament-07 | Inscripciones abiertas, una millonésima de segundo antes | `registration_open` |
| tournament-08 | En preparación, con la fecha límite vencida | `draft` |
| tournament-09 | Finalizado | `finished` |
| tournament-10 | Horas guardadas con decimales | salen con seis decimales |

## Crear un torneo: `create_tournament`

| Campo | Qué acepta |
|---|---|
| `name`, `location` | texto de 1 a 150 caracteres, contados después de quitarle los espacios de los costados; se guarda sin ellos |
| `date` | una fecha; también una que ya pasó |

Los tres son obligatorios y cualquier otro campo se ignora. Responde 201 con sus datos.

Nace en `DRAFT`, sin fecha límite ni hora de inicio, con 7, 3, 1, 1 y 7 puntos (oro, plata, bronce, sin pelea y Festival), 10 minutos por combate y 30 para corregir. Nace también con:

- dos áreas: `Área 1`, `#1E88E5`, y `Área 2`, `#43A047`;
- la estructura inicial y sus 242 categorías, que están en `rules/structure.md`.

| Caso | Situación | Resultado |
|---|---|---|
| newtournament-01 | Todo bien | 201 con esos valores, y las dos áreas guardadas |
| newtournament-02 | Recién creado, se pide su estructura | la inicial |
| newtournament-03 | Recién creado, se piden sus categorías | las 242, en orden |
| newtournament-04 | Un nombre y un lugar con espacios alrededor | 201, y se guardan sin ellos |
| newtournament-05 | Un nombre de solo espacios | 422 `string_too_short` |
| newtournament-06 | Un nombre de 150 caracteres, con espacios alrededor | 201 |
| newtournament-07 | Un lugar de 151 caracteres | 422 `string_too_long` |
| newtournament-08 | Llegan `status`, `points_gold`, `id` y `registration_deadline` | 201: se ignoran |
| newtournament-09 | El nombre de otro torneo | 201 |
| newtournament-10 | Una fecha que ya pasó | 201 |
| newtournament-11 | `{}` | 422 con los tres campos: `name`, `date` y `location` |
| newtournament-12 | La mesa | 403 `No tienes permiso para esta acción` |
| newtournament-13 | Sin token | 401 `No autenticado: falta el token de acceso` |

## Editar un torneo: `update_tournament`

Un campo que falta no cambia. Un campo que no está en la tabla es un error: `extra_forbidden`, `Este campo no existe`. Responde 200 con sus datos.

| Campo, en el orden del contrato | Qué acepta | Cuándo cambia |
|---|---|---|
| `points_gold`, `points_silver`, `points_bronze`, `points_without_fight`, `points_festival` | entero de 0 a 1000 | en `DRAFT` |
| `matches_start_at` | hora con zona, o `null` para borrarla | antes de iniciar: `DRAFT`, `REGISTRATION_OPEN` o `WEIGH_IN` |
| `match_duration_minutes` | entero de 1 a 60 | en `DRAFT` |
| `correction_window_minutes` | entero de 1 a 240 | en `DRAFT` |
| `name` | como al crear | siempre |
| `date` | como al crear | siempre, con las reglas 4 y 9 |
| `location` | como al crear | siempre |
| `registration_deadline` | hora con zona, o `null` para borrarla | en `DRAFT` o `REGISTRATION_OPEN`, con las reglas 8 y 9 |

El formato de los campos da un 422 con la lista de errores. Después, en este orden, el primero que falla responde y no se guarda nada:

1. El torneo no existe: 404 `Torneo no encontrado`.
2. Un campo que no admite `null` llegó `null`: 422 `Estos campos no pueden quedar vacíos: ` y sus nombres, en el orden de la tabla, separados por coma y espacio.
3. Algún punto fuera de `DRAFT`: 409 `Los puntos del ranking solo se cambian con el torneo en preparación`.
4. `date` de otro año, y el torneo tiene algún inscrito: 409 `Con atletas inscritos el torneo no puede pasar a otro año: la edad de cada uno se cuenta por el año del torneo`.
5. `match_duration_minutes` fuera de `DRAFT`: 409 `La duración de los combates solo se cambia con el torneo en preparación`.
6. `correction_window_minutes` fuera de `DRAFT`: 409 `El plazo para corregir combates solo se cambia con el torneo en preparación`.
7. `matches_start_at` después de iniciar: 409 `La hora de inicio de los combates solo se cambia antes de iniciar el torneo`.
8. `registration_deadline`, en este orden:
   - fuera de `DRAFT` y `REGISTRATION_OPEN`: 409 `La fecha límite de inscripción solo se cambia en preparación o con las inscripciones abiertas`;
   - `null` en `REGISTRATION_OPEN`: 422 `Con las inscripciones abiertas la fecha límite no puede quedar vacía`;
   - no es posterior a ahora: 422 `La fecha límite de inscripción debe ser futura`.
9. Llegó `date` o `registration_deadline`, y el torneo está en `DRAFT` o `REGISTRATION_OPEN`: el día de la fecha límite, en UTC, tiene que ser anterior al del torneo. Se miran los valores como quedarían. Si no: 422 `La fecha límite de inscripción debe ser anterior al día del torneo (en UTC)`.

Un campo cuenta como enviado aunque traiga el valor que ya tenía.

| Caso | Situación | Resultado |
|---|---|---|
| edit-01 | `{}` | 200 y no cambia nada |
| edit-02 | Todos los campos, en `DRAFT` | 200 y cambian todos |
| edit-03 | `matches_start_at` y `registration_deadline` en `null`, en `DRAFT` | 200 y quedan vacíos |
| edit-04 | Todos los demás en `null` | 422 con los diez nombres, en orden |
| edit-05 | Puntos 0 y 1000 | 200 |
| edit-06 | Puntos -1 y 1001 | 422 `greater_than_equal`, `Tiene que ser 0 o más`, y `less_than_equal`, `Tiene que ser 1000 o menos` |
| edit-07 | Duración 1 y plazo 1 | 200 |
| edit-08 | Duración 60 y plazo 240 | 200 |
| edit-09 | Duración 0 y plazo 0 | 422 con los dos |
| edit-10 | Duración 61 y plazo 241 | 422 con los dos |
| edit-11 | Fallan todos los campos y llega `status` | 422 con todos los errores en el orden de la tabla, y `status` al final |
| edit-12 | Los puntos que ya tenía, con las inscripciones abiertas | 409 de los puntos |
| edit-13 | Puntos y otro año, con inscritos y las inscripciones abiertas | 409 de los puntos |
| edit-14 | Otro año, con un inscrito | 409 del año |
| edit-15 | Otro día del mismo año, con un inscrito | 200 |
| edit-16 | Otro año, y los inscritos son de otro torneo | 200 |
| edit-17 | Otro año y duración, con un inscrito, en curso | 409 del año |
| edit-18 | Duración y plazo, con las inscripciones abiertas | 409 de la duración |
| edit-19 | Plazo y hora de inicio, en curso | 409 del plazo |
| edit-20 | Hora de inicio, en pesaje | 200 |
| edit-21 | Hora de inicio y fecha límite, en curso | 409 de la hora de inicio |
| edit-22 | Hora de inicio en `null`, finalizado | 409 de la hora de inicio |
| edit-23 | Fecha límite, en pesaje | 409 de la fecha límite |
| edit-24 | Fecha límite en `null`, con las inscripciones abiertas | 422 `no puede quedar vacía` |
| edit-25 | Fecha límite en este instante exacto | 422 `debe ser futura` |
| edit-26 | Fecha límite una millonésima de segundo después de ahora | 200 |
| edit-27 | Fecha límite el último instante del día anterior al torneo | 200 |
| edit-28 | Fecha límite a las 00:00 UTC del día del torneo | 422 `debe ser anterior` |
| edit-29 | Fecha límite a las 20:00 de Bolivia del día anterior, que ya es el día del torneo en UTC | 422 `debe ser anterior` |
| edit-30 | Fecha límite que ya pasó y es posterior al torneo | 422 `debe ser futura` |
| edit-31 | Solo la fecha, y queda el mismo día que la fecha límite guardada | 422 `debe ser anterior` |
| edit-32 | Lo mismo, en pesaje | 200: la fecha límite ya no se mira |
| edit-33 | Fecha y fecha límite nuevas, que solo valen juntas | 200 |
| edit-34 | La fecha y `registration_deadline` en `null`, en `DRAFT` | 200 |
| edit-35 | Nombre, lugar y fecha del mismo año, finalizado | 200 |
| edit-36 | Fecha límite nueva, con las inscripciones abiertas | 200 y sigue `registration_open` |
| edit-37 | El torneo no existe y `name` es `null` | 404 |
| edit-38 | El torneo no existe y un campo está mal | 422 |
| edit-39 | `date` es `null` y la fecha límite ya pasó | 422 de los campos vacíos |
| edit-40 | Un nombre con espacios alrededor | 200, y se guarda sin ellos |
| edit-41 | Un nombre de solo espacios | 422 `string_too_short` |
| edit-42 | La mesa | 403 `No tienes permiso para esta acción` |
| edit-43 | Sin token | 401 `No autenticado: falta el token de acceso` |
| edit-44 | Una regla falla después de otra que pasa: nombre nuevo y fecha límite que ya pasó | 422, y el nombre queda igual |
| edit-45 | Solo la fecha límite, en `DRAFT`, y la hora de inicio ya guardada | 200, y la hora de inicio queda igual |

## Abrir las inscripciones: `open_registration`

Primero el 404. Después tiene que estar en `DRAFT`: 409 `Solo se pueden abrir las inscripciones de un torneo en preparación`. Después, tener una fecha límite posterior a ahora: 409 `Primero hay que fijar una fecha límite de inscripción futura`. Queda en `REGISTRATION_OPEN` y responde 200 con sus datos.

| Caso | Situación | Resultado |
|---|---|---|
| open-01 | Todo bien | 200 `registration_open` |
| open-02 | Sin fecha límite | 409 de la fecha límite |
| open-03 | La fecha límite es este instante exacto | 409 de la fecha límite |
| open-04 | La fecha límite es una millonésima de segundo después | 200 |
| open-05 | Ya estaban abiertas | 409 `Solo se pueden abrir…` |
| open-06 | En pesaje | 409, el mismo texto |
| open-07 | No existe | 404 `Torneo no encontrado` |
| open-08 | La mesa | 403 `No tienes permiso para esta acción` |
| open-09 | Sin token | 401 `No autenticado: falta el token de acceso` |

## Cerrar las inscripciones: `close_registration`

Primero el 404. Después tiene que estar en `REGISTRATION_OPEN` y no haber vencido la fecha límite: 409 `Las inscripciones no están abiertas`. La fecha límite pasa a ser ahora; en la base sigue `REGISTRATION_OPEN`, que desde ese instante es pesaje. Responde 200 con sus datos.

| Caso | Situación | Resultado |
|---|---|---|
| close-01 | Todo bien | 200 `weigh_in`, y la fecha límite es ahora |
| close-02 | La fecha límite es este instante exacto | 409 |
| close-03 | Ya venció | 409, y la fecha límite queda igual |
| close-04 | En preparación | 409 |
| close-05 | En curso | 409 |
| close-06 | No existe | 404 `Torneo no encontrado` |
| close-07 | La mesa | 403 `No tienes permiso para esta acción` |
| close-08 | Sin token | 401 `No autenticado: falta el token de acceso` |
| close-09 | Recién cerradas, se inicia el torneo | 200 |
