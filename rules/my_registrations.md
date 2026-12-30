# Las inscripciones de una familia

Cómo entra una familia está en `rules/family_access.md`. Los datos de una inscripción, cuándo se acepta y con qué estado nace, en `rules/registrations.md`. Aquí está solo lo que cambia cuando la hace una familia.

Una familia cambia inscripciones solo con el torneo en `REGISTRATION_OPEN` ahora: desde el instante de la fecha límite es pesaje, y ahí solo un administrador. Un atleta o una inscripción de otra cuenta es como si no existiera.

## Ver las mías: `list_my_registrations`

Las de todos sus atletas, por `id`, las haya hecho ella o el organizador, con todos los datos de `list_registrations`: también los pesos, y `weigh_in_status` sin esconder. No importa el estado del torneo.

`tournament_id` es opcional. No hay otro filtro.

| Caso | Situación | Resultado |
|---|---|---|
| myregistrations-01 | Dos atletas inscritos en tres torneos; hay de otra cuenta | las suyas, por `id` y con todos sus datos |
| myregistrations-02 | Las de un torneo | solo esas |
| myregistrations-03 | Un torneo que no existe | lista vacía |
| myregistrations-04 | La otra cuenta | solo la suya |
| myregistrations-05 | La otra cuenta, en un torneo donde no tiene | lista vacía |
| myregistrations-06 | Entra por primera vez | lista vacía |
| myregistrations-07 | `tournament_id=x` | 422 `int_parsing` |
| myregistrations-08 | El administrador | 403 `Esta acción es solo para cuentas`, sin ningún dato |
| myregistrations-09 | La mesa | igual |
| myregistrations-10 | Sin token | 401, sin ningún dato |
| myregistrations-11 | Llega `category_id` | se ignora |

## Inscribir: `create_my_registration`

Llegan `athlete_id` y `category_id`, enteros desde 1. Un campo de más se ignora. Después del formato, en este orden:

1. El atleta no es suyo: 404 `Atleta no encontrado`.
2. La categoría no existe o es de un torneo en preparación: 404 `Categoría no encontrada`.
3. El torneo no está en `REGISTRATION_OPEN`: 409 `Las inscripciones no están abiertas`.
4. No encaja, o ya está inscrito: los mismos errores de `create_registration`, en el mismo orden.

Responde 201 con sus datos. `registered_by_account_id` es su cuenta.

| Caso | Situación | Resultado |
|---|---|---|
| myenroll-01 | Encaja en una de combate | 201 con todos los datos, `pending`, y queda guardada a su nombre |
| myenroll-02 | En una de poomsae | `not_required` |
| myenroll-03 | En Festival | `not_required` |
| myenroll-04 | Ya está en poomsae y va a combate | 201 |
| myenroll-05 | Un milisegundo antes de la fecha límite | 201 |
| myenroll-06 | En el instante exacto de la fecha límite | 409 |
| myenroll-07 | En pesaje | 409 |
| myenroll-08 | En curso | 409 |
| myenroll-09 | Finalizado | 409 |
| myenroll-10 | En preparación | 404 `Categoría no encontrada` |
| myenroll-11 | El atleta no es de ninguna cuenta | 404 `Atleta no encontrado` |
| myenroll-12 | El atleta es de otra | 404, sin ningún dato |
| myenroll-13 | No existe ninguno de los dos | 404 `Atleta no encontrado` |
| myenroll-14 | La categoría no existe | 404 `Categoría no encontrada` |
| myenroll-15 | No encaja por el peso | 422 |
| myenroll-16 | En pesaje y no encaja | 409 |
| myenroll-17 | De otro género | 422 |
| myenroll-18 | Ya está inscrito en esa | 409 `El atleta ya está inscrito en esta categoría` |
| myenroll-19 | Ya está en otra de combate | 409 `combate` |
| myenroll-20 | Ya está en otra de poomsae | 409 `poomsae` |
| myenroll-21 | Llegan `registered_by_account_id`, `weigh_in_status` e `id` | se ignoran |
| myenroll-22 | `{}` | 422 con los dos campos, en orden |
| myenroll-23 | Los dos campos mal | 422 con los dos, en orden |
| myenroll-24 | El administrador | 403, y no se inscribe |
| myenroll-25 | La mesa | 403, y no se inscribe |
| myenroll-26 | Sin token | 401, y no se inscribe |
| myenroll-27 | Un JSON roto, sin token | 422 `json_invalid` |
| myenroll-28 | Lo retira y lo inscribe de nuevo | 201 |

## Retirar: `delete_my_registration`

Borra la inscripción y responde 204 sin cuerpo. Primero, si no es de un atleta suyo: 404 `Inscripción no encontrada`. Después, si el torneo no está en `REGISTRATION_OPEN`: 409 `Las inscripciones no están abiertas`.

| Caso | Situación | Resultado |
|---|---|---|
| mywithdraw-01 | La hizo ella | 204 |
| mywithdraw-02 | La hizo el organizador | 204 |
| mywithdraw-03 | Se retira dos veces | la segunda, 404 |
| mywithdraw-04 | En el instante exacto de la fecha límite | 409, y sigue inscrito |
| mywithdraw-05 | En pesaje | 409, y sigue inscrito |
| mywithdraw-06 | En curso | 409, y sigue inscrito |
| mywithdraw-07 | Finalizado | 409, y sigue inscrito |
| mywithdraw-08 | En preparación | 409, y sigue inscrito |
| mywithdraw-09 | Es de otra cuenta | 404, y sigue inscrito |
| mywithdraw-10 | Es de otra cuenta, y el torneo está en pesaje | 404 |
| mywithdraw-11 | La hizo ella, pero el atleta ya no es suyo | 404, y sigue inscrito |
| mywithdraw-12 | No existe | 404 |
| mywithdraw-13 | La ruta no es un número | 422 `int_parsing` |
| mywithdraw-14 | El administrador | 403, y sigue inscrito |
| mywithdraw-15 | La mesa | 403, y sigue inscrito |
| mywithdraw-16 | Sin token | 401, y sigue inscrito |
| mywithdraw-17 | El atleta tiene otra inscripción, y en la categoría hay otro atleta | las otras dos no cambian |
