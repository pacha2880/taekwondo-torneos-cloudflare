# Editar un torneo

Operación `update_tournament`. Los datos que responde están en `rules/tournament.md`; cómo se leen fechas y horas, en `rules/dates_and_numbers.md`; el orden de las comprobaciones de formato, en `rules/validation.md`.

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
| edit-46 | Solo el nombre, y la fecha límite guardada es posterior al torneo | 200: solo se mira si llega una de las dos |
