# Torneo: crear, ver y mover de estado

Quién puede llamar cada operación está en `rules/access.md`; los estados, en `rules/start.md`; cómo se leen fechas, horas y números, en `rules/dates_and_numbers.md`; la estructura con la que nace, en `rules/structure.md`. Cómo se edita, en `rules/tournament_update.md`.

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
