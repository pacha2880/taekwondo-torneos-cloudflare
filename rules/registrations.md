# Inscripciones: crear, ver, cambiar de categoría y retirar

Quién puede llamar cada operación está en `rules/access.md`; los estados del torneo, en `rules/start.md`; cuándo un atleta encaja, en «Quién encaja» de `rules/categories.md`; la forma de los 422, en `rules/validation.md`; el pesaje, en `rules/weigh_in.md`.

El estado que cuenta es el de ahora: un torneo guardado como `REGISTRATION_OPEN` está en pesaje desde el instante exacto de su fecha límite.

## Sus datos

`id`, `athlete_id`, `category_id`, `athlete` (los datos de `rules/athletes.md`, con su `club`), `category` (los datos de `rules/categories.md`), `weigh_in_status`, `poomsae_absence`, `first_weight_kg`, `second_weight_kg` y `registered_by_account_id`. La entrega del premio no sale. Son datos privados de menores: solo los ven un `ADMIN`, el pesaje y la familia del atleta (`rules/my_registrations.md`).

`weigh_in_status` sale tal como está, también `failed_first` y `second_allowed`: aquí no se esconden, como sí en `list_category_registrants`.

## Estado con el que nace

`NOT_REQUIRED` en Festival y en poomsae, que no se pesan; `PENDING` en combate. Sin ningún peso.

## Inscribir: `create_registration`

Llegan `athlete_id` y `category_id`, enteros desde 1. Un campo de más se ignora. Después del formato, en este orden:

1. El atleta no existe: 404 `Atleta no encontrado`.
2. La categoría no existe: 404 `Categoría no encontrada`.
3. El torneo no está en `REGISTRATION_OPEN` ni en `WEIGH_IN`: 409 `Las inscripciones no están abiertas`.
4. El atleta no encaja: 422, con el primero que falle de la tabla de abajo.
5. Ya está inscrito en esa categoría: 409 `El atleta ya está inscrito en esta categoría`.
6. Ya está inscrito en otra de la misma `discipline` de ese torneo: 409 `El atleta ya está inscrito en otra categoría de combate de este torneo`, o `de poomsae`. Festival cuenta como combate.

| Qué falla | `detail`, un texto |
|---|---|
| Género | `El género del atleta no coincide con el de la categoría` |
| Pesa menos que `min_weight` | `El peso del atleta es menor al mínimo de la categoría` |
| Pesa más que `max_weight` | `El peso del atleta es mayor al máximo de la categoría` |
| Edad, y la categoría tiene tope | `La edad del atleta (10) no corresponde a la categoría (Festival: 0 a 9 años)` |
| Edad, sin tope | `La edad del atleta (9) no corresponde a la categoría (Cadete: 10 años o más)` |
| Grado | `El grado del atleta no corresponde al grupo «Novatos» de la categoría` |

Entre los paréntesis van la edad del atleta, el `age_label` de la categoría y sus límites; entre las comillas, el nombre del grupo de grado.

Responde 201 con los datos de la inscripción. `registered_by_account_id` es `null`, aunque el atleta tenga cuenta: la hizo el organizador.

En los casos, los pesos van de «Hasta 40 kg» a «Más de 40 kg», que empieza en 40,1.

| Caso | Situación | Resultado |
|---|---|---|
| enroll-01 | Encaja en una de combate, con las inscripciones abiertas | 201 con todos los datos, `pending`, y queda guardada |
| enroll-02 | En una de poomsae | `not_required` |
| enroll-03 | En Festival | `not_required` |
| enroll-04 | En pesaje | 201, `pending` |
| enroll-05 | En el instante exacto de la fecha límite | 201: es pesaje |
| enroll-06 | En preparación | 409 `Las inscripciones no están abiertas` |
| enroll-07 | En curso | 409, el mismo texto |
| enroll-08 | Finalizado | 409, el mismo texto |
| enroll-09 | El atleta no existe | 404 `Atleta no encontrado` |
| enroll-10 | La categoría no existe | 404 `Categoría no encontrada` |
| enroll-11 | No existe ninguno de los dos | 404 `Atleta no encontrado` |
| enroll-12 | De otro género | 422 |
| enroll-13 | Pesa 0,1 kg menos que el mínimo | 422, menor al mínimo |
| enroll-14 | Pesa 0,1 kg más que el máximo | 422, mayor al máximo |
| enroll-15 | Pesa el mínimo exacto | 201 |
| enroll-16 | Cumple 9 el 1 de enero, y la categoría empieza en 10 | 422 `(Cadete: 10 años o más)` |
| enroll-17 | Cumple 10 el 31 de diciembre y la categoría es Festival | 422 `(Festival: 0 a 9 años)` |
| enroll-18 | Cumple 10 el 31 de diciembre y la categoría empieza en 10 | 201 |
| enroll-19 | Un grado más alto que los del grupo | 422 con el nombre del grupo |
| enroll-20 | Un grado más bajo | 422 con el nombre del grupo |
| enroll-21 | Fallan género, peso, edad y grado | solo el género |
| enroll-22 | Fallan peso, edad y grado | solo el peso |
| enroll-23 | Fallan edad y grado | solo la edad |
| enroll-24 | Ya está inscrito en esa categoría | 409 |
| enroll-25 | Ya está en otra de combate del torneo | 409 `combate` |
| enroll-26 | Ya está en otra de poomsae del torneo | 409 `poomsae` |
| enroll-27 | Está en Festival y se lo inscribe en combate | 409 `combate` |
| enroll-28 | Está en poomsae y se lo inscribe en combate | 201 |
| enroll-29 | Está en combate, en otro torneo | 201 |
| enroll-30 | Ya está inscrito ahí y ya no encaja | 422: primero se mira si encaja |
| enroll-31 | En curso y no encaja | 409: primero se mira el torneo |
| enroll-32 | Otro atleta ya está en esa categoría | 201 |
| enroll-33 | Llegan `weigh_in_status`, `registered_by_account_id` e `id` | 201: se ignoran |
| enroll-34 | `{}` | 422 con los dos campos, en orden |
| enroll-35 | `athlete_id` 0 y `category_id` `"x"` | 422 con los dos, en orden |
| enroll-36 | La mesa | 403 `No tienes permiso para esta acción`, sin ningún dato |
| enroll-37 | El pesaje | 403, sin ningún dato |
| enroll-38 | Sin token | 401 `No autenticado: falta el token de acceso`, sin ningún dato |
| enroll-39 | Un usuario del equipo con rol `ADMIN` | 201 |
| enroll-40 | Un JSON roto, sin token | 422 `json_invalid` |
| enroll-41 | El torneo es del año siguiente, cuando cumple 10 | 201: cuenta el año del torneo |
| enroll-42 | Lo descalificaron por peso, lo retiran y lo inscriben de nuevo | 201, `pending` y sin pesos |
| enroll-43 | Pesa el máximo exacto | 201 |

## El club con el que compite

Cada inscripción guarda el club con el que compite el atleta, y todo lo del torneo usa ese: el sorteo, las llaves de exhibición, los combates y las colas, `list_club_matches`, la pantalla en vivo, los inscritos de una categoría, los podios, la premiación, la clasificación de poomsae y el ranking. Si el club cambia de nombre, todos los torneos muestran el nuevo.

Cuando cambia el club del atleta, el de cada una de sus inscripciones depende del estado de ahora de su torneo y de quién lo cambia. El atleta cambia siempre y nadie recibe un error por esto:

| El torneo está en | Lo cambia la familia (`update_my_athlete`) | Lo cambia un administrador (`update_athlete`) |
|---|---|---|
| `REGISTRATION_OPEN` | cambia | cambia |
| `WEIGH_IN` o `IN_PROGRESS` | conserva el anterior | cambia |
| `DRAFT` o `FINISHED` | conserva el anterior | conserva el anterior |

Mandar el club que el atleta ya tenía no cuenta como cambio.

| Caso | Situación | Resultado |
|---|---|---|
| competingclub-01 | Lo cambia la familia, con inscripciones abiertas | la inscripción cambia |
| competingclub-02 | Lo cambia la familia, en pesaje | conserva el anterior, y el atleta cambia |
| competingclub-03 | Lo cambia la familia, en curso | conserva el anterior, y el atleta cambia |
| competingclub-04 | Lo cambia la familia, finalizado | conserva el anterior, y el atleta cambia |
| competingclub-05 | Lo cambia un administrador, con inscripciones abiertas | la inscripción cambia |
| competingclub-06 | Lo cambia un administrador, en pesaje | la inscripción cambia |
| competingclub-07 | Lo cambia un administrador, en curso | la inscripción cambia |
| competingclub-08 | Lo cambia un administrador, finalizado | conserva el anterior, y el atleta cambia |
| competingclub-09 | La familia, en el instante exacto de la fecha límite | conserva el anterior |
| competingclub-10 | La familia, un microsegundo antes de la fecha límite | la inscripción cambia |
| competingclub-11 | Un administrador, en el instante exacto de la fecha límite | la inscripción cambia |
| competingclub-12 | La familia, inscrito en tres torneos: abierto, en pesaje y finalizado | cambia solo la del abierto |
| competingclub-13 | Un administrador, inscrito en tres: finalizado, en curso y en pesaje | cambian las dos sin finalizar |
| competingclub-14 | La familia, dos inscripciones en un torneo abierto | cambian las dos |
| competingclub-15 | La familia, dos inscripciones en un torneo en pesaje | ninguna cambia |
| competingclub-16 | Un administrador, dos inscripciones en un torneo en curso | cambian las dos |
| competingclub-17 | Hay otro atleta inscrito en la misma categoría | el suyo no cambia |
| competingclub-18 | Un administrador cambia el nombre y manda el club que el atleta ya tenía; la inscripción tiene otro | la inscripción conserva el suyo |
| competingclub-19 | La familia cambia el club y el peso, confirmado, con inscripciones abiertas | la inscripción pasa de categoría y cambia de club |
| competingclub-20 | Lo mismo, sin confirmar | 409, y no cambia nada |
| competingclub-49 | Lo cambia un administrador, en preparación | la inscripción queda como está |

Al inscribir se guarda el club del atleta en ese momento. Si ya tiene otra inscripción en el torneo, el de esa: en un torneo compite por un solo club. En las respuestas de inscripción, `athlete` es el atleta con su club de ahora.

| Caso | Situación | Resultado |
|---|---|---|
| competingclub-21 | Se inscribe a un atleta | guarda su club de ahora |
| competingclub-22 | Ya inscrito, la familia le cambió el club en pesaje y se lo inscribe en poomsae | guarda el de la otra inscripción, y `athlete` muestra el de ahora |
| competingclub-23 | Su otra inscripción es de otro torneo | guarda el de ahora |
| competingclub-24 | Una familia agrega otra modalidad, y su otra inscripción tiene otro club | guarda el de la otra inscripción |
| competingclub-25 | En el torneo hay otro atleta, con otro club | guarda el suyo |
| competingclub-26 | La inscripción pasa de categoría | conserva el club |

En estos casos el club de la inscripción no es el que el atleta tiene ahora:

| Caso | Situación | Resultado |
|---|---|---|
| competingclub-27 | El ranking | suma al club de la inscripción |
| competingclub-28 | Los podios | muestran el de la inscripción |
| competingclub-29 | La cola de un área | muestra el de la inscripción |
| competingclub-30 | La pantalla en vivo | muestra el de la inscripción |
| competingclub-31 | Los combates del club de la inscripción | salen |
| competingclub-32 | Los combates del club actual del atleta, que es otro | lista vacía |
| competingclub-33 | Los inscritos de una categoría | muestran el de la inscripción |
| competingclub-34 | La premiación | muestra el de la inscripción |
| competingclub-35 | La planilla de una categoría | muestra el de la inscripción, en combates y lugares |
| competingclub-36 | La clasificación de poomsae | muestra el de la inscripción |
| competingclub-37 | El ranking, con un inscrito en Festival | suma al club de la inscripción |
| competingclub-38 | Los candidatos a exhibición | muestran el de la inscripción |
| competingclub-39 | La cola, con un combate de exhibición | muestra el de la inscripción |
| competingclub-40 | Los combates del club actual, con uno de exhibición | lista vacía |
| competingclub-41 | Se inicia un torneo de cuatro, con los clubes de las inscripciones cruzados | el sorteo separa por el de la inscripción |
| competingclub-42 | Se inicia con uno sin pesar | `not_weighed_in` muestra el de la inscripción |
| competingclub-43 | Se arma una exhibición de cuatro, con los clubes cruzados | el sorteo separa por el de la inscripción |
| competingclub-44 | Finalizado, un administrador cambia el club después de verse el ranking | el ranking no se mueve |
| competingclub-45 | Finalizado, un administrador cambia el club después de verse los podios | los podios no se mueven |
| competingclub-46 | En curso, un administrador cambia el club después de verse los podios | los podios muestran el nuevo |
| competingclub-47 | Finalizado, el club cambia de nombre | el ranking muestra el nombre nuevo |
| competingclub-48 | En curso, un administrador cambia el club con la pantalla en vivo vista | la pantalla muestra el nuevo |

## Ver las inscripciones: `list_registrations`

Una lista por `id`. Los filtros `category_id` y `tournament_id` son opcionales y se suman; en un 422 van en ese orden. No importa el estado del torneo.

| Caso | Situación | Resultado |
|---|---|---|
| registrations-01 | Sin filtros, el pesaje | todas, por `id`, con todos sus datos |
| registrations-02 | Las de un torneo | solo esas |
| registrations-03 | Las de una categoría | solo esas |
| registrations-04 | Una categoría y su torneo | las de la categoría |
| registrations-05 | Una categoría y otro torneo | lista vacía |
| registrations-06 | Una categoría que no existe | lista vacía |
| registrations-07 | Un torneo que no existe | lista vacía |
| registrations-08 | Un torneo en preparación, el pesaje | salen |
| registrations-09 | Una en cada estado de pesaje | cada una con el suyo, sin esconder ninguno |
| registrations-10 | Con los dos pesos, y otra ausente en poomsae | salen los pesos y `no_show` |
| registrations-11 | La mesa | 403 `No tienes permiso para esta acción`, sin ningún dato |
| registrations-12 | Premiación | 403, sin ningún dato |
| registrations-13 | Sin token | 401 `No autenticado: falta el token de acceso`, sin ningún dato |
| registrations-14 | Un `ADMIN` | 200 |
| registrations-15 | Los dos filtros mal | 422 con los dos, primero `category_id` |
| registrations-16 | No hay ninguna | lista vacía |
| registrations-17 | El `id` del atleta no es el de su club ni el de la inscripción | salen los tres, cada uno con el suyo |
| registrations-18 | Dos categorías, y solo la primera tiene llave | `has_bracket` es `true` solo en la primera |

## Cambiar de categoría: `update_registration_category`

Llega `category_id`, entero desde 1. Un campo de más se ignora. Después del formato, en este orden:

1. La inscripción no existe: 404 `Inscripción no encontrada`.
2. El torneo no está en `REGISTRATION_OPEN` ni en `WEIGH_IN`: 409 `Las inscripciones no están abiertas`.
3. La categoría no existe: 404 `Categoría no encontrada`.
4. Es de otro torneo: 422 `La categoría es de otro torneo`.
5. Es la que ya tenía: 200 y no cambia nada, tampoco el pesaje. No se mira si encaja.
6. Es de otra `discipline`: 422 `El cambio de categoría es dentro de la misma modalidad`.
7. El atleta no encaja: 422, como al inscribir.

Si pasa todo, la inscripción conserva su `id` y quién la hizo, pierde los dos pesos y queda con el estado con el que nace una en esa categoría. Responde 200 con sus datos.

| Caso | Situación | Resultado |
|---|---|---|
| changecategory-01 | A otra de combate donde encaja | 200 con todos los datos, `pending` |
| changecategory-02 | En pesaje, ya habilitado con dos pesos | pierde los dos y queda `pending` |
| changecategory-03 | La misma que tenía, y ya no encaja ahí | 200: conserva los pesos y el estado |
| changecategory-04 | De combate a Festival | `not_required` |
| changecategory-05 | De Festival a combate | `pending` |
| changecategory-06 | De una de poomsae a otra | `not_required` |
| changecategory-07 | De combate a poomsae | 422, la modalidad |
| changecategory-08 | A una de otro torneo | 422, el torneo |
| changecategory-09 | A una de otro torneo y otra modalidad | 422, el torneo |
| changecategory-10 | No encaja por el peso | 422, el peso |
| changecategory-11 | Otra modalidad, y tampoco encaja | 422, la modalidad |
| changecategory-12 | La inscripción no existe | 404 `Inscripción no encontrada` |
| changecategory-13 | No existe la inscripción ni la categoría | 404 `Inscripción no encontrada` |
| changecategory-14 | La categoría no existe | 404 `Categoría no encontrada` |
| changecategory-15 | En curso | 409, y no cambia nada |
| changecategory-16 | Finalizado | 409 |
| changecategory-17 | En preparación | 409 |
| changecategory-18 | En el instante exacto de la fecha límite | 200: es pesaje |
| changecategory-19 | En curso, y la categoría no existe | 409 |
| changecategory-20 | En curso, la misma que tenía | 409 |
| changecategory-21 | Descalificado por peso | 200, y queda `pending` |
| changecategory-22 | La hizo una cuenta | 200, y conserva quién la hizo |
| changecategory-23 | Otro atleta está en la categoría que deja | su inscripción no cambia |
| changecategory-24 | `{}` | 422 `missing` |
| changecategory-25 | La ruta y el campo mal | 422 con los dos, primero la ruta |
| changecategory-26 | La mesa | 403, sin ningún dato |
| changecategory-27 | El pesaje | 403, sin ningún dato |
| changecategory-28 | Sin token | 401, sin ningún dato |
| changecategory-29 | Un usuario del equipo con rol `ADMIN` | 200 |
| changecategory-30 | Un JSON roto, sin token | 422 `json_invalid` |
| changecategory-31 | Llega también `athlete_id` | se ignora |

## Retirar: `delete_registration`

Borra la inscripción, con pesaje cargado o sin él, y responde 204 sin cuerpo. Primero el 404 `Inscripción no encontrada`; después, si el torneo no está en `REGISTRATION_OPEN` ni en `WEIGH_IN`, 409 `Las inscripciones no están abiertas`.

| Caso | Situación | Resultado |
|---|---|---|
| withdraw-01 | Inscripciones abiertas | 204 |
| withdraw-02 | Se retira dos veces | la segunda, 404 `Inscripción no encontrada` |
| withdraw-03 | En pesaje, ya habilitado | 204 |
| withdraw-04 | En el instante exacto de la fecha límite | 204 |
| withdraw-05 | En preparación | 409, y sigue inscrito |
| withdraw-06 | En curso | 409, y sigue inscrito |
| withdraw-07 | Finalizado | 409, y sigue inscrito |
| withdraw-08 | No existe | 404 |
| withdraw-09 | El atleta tiene otra inscripción, y en la categoría hay otro atleta | 204, y las otras dos no cambian |
| withdraw-10 | La mesa | 403, y sigue inscrito |
| withdraw-11 | El pesaje | 403, y sigue inscrito |
| withdraw-12 | Sin token | 401, y sigue inscrito |
| withdraw-13 | Un usuario del equipo con rol `ADMIN` | 204 |
| withdraw-14 | La ruta no es un número | 422 `int_parsing` |
