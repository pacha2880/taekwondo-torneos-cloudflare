# Los atletas de una familia

Cómo entra una familia está en `rules/family_access.md`. Los datos de un atleta, qué acepta cada campo y qué es un parecido, en `rules/athletes.md`; qué pasa con sus inscripciones al editarlo, en `rules/athlete_update.md`. Aquí está solo lo que cambia cuando lo pide una familia.

**Un atleta de otra cuenta, o de ninguna, es como si no existiera:** 404 `Atleta no encontrado`. Los suyos salen con todos sus datos, también CI, fecha de nacimiento, peso y estatura.

Los casos con ★ son distintos de la API anterior a propósito: el medio emoji de `rules/athletes.md`.

## Ver los míos: `list_my_athletes`

Una lista por nombre y después por `id`, en el orden de `rules/data.md`.

| Caso | Situación | Resultado |
|---|---|---|
| myathletes-01 | Tiene varios, dos con el mismo nombre; hay de otra cuenta y de ninguna | solo los suyos, en orden |
| myathletes-02 | La otra cuenta | solo el suyo |
| myathletes-03 | Tiene uno | con todos sus datos |
| myathletes-04 | Entra por primera vez | lista vacía |
| myathletes-05 | El administrador | 403 `Esta acción es solo para cuentas`, sin ningún dato |
| myathletes-06 | La mesa | igual |
| myathletes-07 | Sin token | 401 `No autenticado: falta el token de acceso`, sin ningún dato |

## Ver uno: `read_my_athlete`

| Caso | Situación | Resultado |
|---|---|---|
| myathlete-01 | Es suyo | 200 con todos sus datos |
| myathlete-02 | Es de otra cuenta | 404, sin ningún dato |
| myathlete-03 | No es de ninguna | 404 |
| myathlete-04 | No existe | 404, el mismo texto |
| myathlete-05 | La ruta no es un número | 422 `int_parsing` |
| myathlete-06 | El administrador | 403, sin ningún dato |
| myathlete-07 | Sin token | 401, sin ningún dato |

## Crear: `create_my_athlete`

Los campos y la respuesta son los de `create_athlete`, y el atleta nace en la cuenta. Después del formato, en este orden:

1. El club no existe: 404 `Club no encontrado`.
2. La cuenta ya tiene 200 atletas: 422 `Una cuenta puede tener hasta 200 atletas`.
3. Otro atleta tiene ese CI: 409 `Ya existe un atleta con ese CI. Pídele al organizador que lo vincule a tu cuenta`. Nunca se vincula solo.

`similar_athlete_ids` trae también los de otras cuentas: es un aviso con el `id` y nada más.

| Caso | Situación | Resultado |
|---|---|---|
| mynewathlete-01 | Con CI y estatura | 201, y queda en su cuenta |
| mynewathlete-02 | Sin ninguno de los dos, y declara que no tiene CI | 201, los dos `null` |
| mynewathlete-03 | Llegan `id` y el `account_id` de otra | se ignoran: queda en la suya |
| mynewathlete-04 | El CI es de un atleta de otra cuenta | 409 |
| mynewathlete-05 | El CI es de uno sin cuenta | 409, el mismo texto |
| mynewathlete-06 | El CI es de otro suyo, en minúsculas | 409, el mismo texto |
| mynewathlete-07 | El club no existe y el CI es de otro | 404 `Club no encontrado` |
| mynewathlete-08 | Tiene 199 | 201 |
| mynewathlete-09 | Tiene 200 | 422, y no se crea |
| mynewathlete-10 | Otra cuenta tiene 200 | 201 |
| mynewathlete-11 | Tiene 200 y el club no existe | 404 |
| mynewathlete-12 | Tiene 200 y el CI es de otro | 422 |
| mynewathlete-13 | Se parece a uno de otra cuenta | 201, con su `id` en `similar_athlete_ids` y nada más de él |
| mynewathlete-14 | `{}` | 422 con los seis obligatorios y el de `ci`, en orden |
| mynewathlete-15 | El CI y el club mal | 422 con los dos, en orden |
| mynewathlete-16 ★ | Un nombre con medio emoji | 422 `string_type` |
| mynewathlete-17 | Es su primer pedido | 201: se crean la cuenta y el atleta |
| mynewathlete-18 | Después ve los suyos | sale |
| mynewathlete-19 | El administrador | 403, y no se crea |
| mynewathlete-20 | La mesa | 403, y no se crea |
| mynewathlete-21 | Sin token | 401, y no se crea |
| mynewathlete-22 | Un JSON roto, sin token | 422 `json_invalid` |
| mynewathlete-23 | Peso 0 | 422 `greater_than`, y no se crea |
| mynewathlete-24 | Peso 300 | 201 |
| mynewathlete-25 | Peso 300,1 | 422 `less_than_equal`, y no se crea |
| mynewathlete-26 | No llegan ni el CI ni `has_no_ci` | 422 `Escribe el CI o marca que no tiene`, y no se crea |
| mynewathlete-27 | Un CI, y declara que no tiene | 422 `Si no tiene CI, deja el CI vacío`, y no se crea |

## Editar: `update_my_athlete`

Todo es como en `update_athlete`, con cuatro diferencias:

- Después del formato, y antes que lo demás, si no es suyo: 404 `Atleta no encontrado`.
- El 409 del CI es el de `create_my_athlete`.
- Una familia solo cambia inscripciones con el torneo en `REGISTRATION_OPEN`. Si dejaría de encajar en un torneo en `WEIGH_IN`, también por la fecha límite vencida, recibe el mismo 409 que en `IN_PROGRESS`, aunque lo confirme.
- Un club nuevo pasa solo a sus inscripciones de torneos en `REGISTRATION_OPEN`: «El club con el que compite» de `rules/registrations.md`.

| Caso | Situación | Resultado |
|---|---|---|
| myeditathlete-01 | Nombre, CI, peso y club | 200 y cambian |
| myeditathlete-02 | `{}` | 200 y no cambia nada |
| myeditathlete-03 | Varios en `null`, también el CI | 422 `Escribe el CI o marca que no tiene`, y no cambia nada |
| myeditathlete-23 | CI y estatura en `null`, y declara que no tiene CI | se borran los dos; lo demás queda |
| myeditathlete-24 | Un CI, y declara que no tiene | 422 `Si no tiene CI, deja el CI vacío`, y no cambia nada |
| myeditathlete-25 | Estaba guardado sin CI, y llega solo el nombre | 200 |
| myeditathlete-04 | Llegan `id` y el `account_id` de otra | se ignoran |
| myeditathlete-05 | El CI que ya tenía | 200 |
| myeditathlete-06 | Es de otra cuenta | 404, sin ningún dato, y no cambia |
| myeditathlete-07 | No es de ninguna | 404, y no cambia |
| myeditathlete-08 | No existe, y el club tampoco | 404 `Atleta no encontrado` |
| myeditathlete-09 | El club no existe | 404 `Club no encontrado`, y no cambia nada |
| myeditathlete-10 | El CI es de otro | 409 con el texto para familias, y no cambia nada |
| myeditathlete-11 | El club no existe y el CI es de otro | 404 |
| myeditathlete-12 | Queda parecido a uno de otra cuenta | sale en `similar_athlete_ids` |
| myeditathlete-13 | Fallan la ruta, la consulta y un campo | los tres errores, en ese orden |
| myeditathlete-14 ★ | Un CI con medio emoji | 422 `string_type` |
| myeditathlete-15 | El administrador | 403, y no cambia |
| myeditathlete-16 | La mesa | 403, y no cambia |
| myeditathlete-17 | Sin token | 401, y no cambia |
| myeditathlete-18 | Un JSON roto, sin token | 422 `json_invalid` |
| myeditathlete-19 | Es de otra cuenta y el nombre está vacío | 422: el formato va primero, y no dice si existe |
| myeditathlete-20 | Un nombre, y peso 0 | 422 `greater_than`, y no cambia nada |
| myeditathlete-21 | Peso 300 | 200 |
| myeditathlete-22 | Un nombre, y peso 300,1 | 422 `less_than_equal`, y no cambia nada |

Con inscripciones. Los pesos van de «Hasta 40 kg» a «Más de 40 kg»:

| Caso | Situación | Resultado |
|---|---|---|
| myrefit-01 | Inscripciones abiertas, pasa de 40 a 40,1 kg, sin confirmar | 409 que pide confirmar, y no cambia nada |
| myrefit-02 | Lo mismo, confirmado | pasa a «Más de 40 kg» y conserva quién la hizo |
| myrefit-03 | En pesaje, confirmado | 409 con el nombre del torneo, y no cambia nada |
| myrefit-04 | En pesaje, sin confirmar | el mismo 409: no se pide confirmar |
| myrefit-05 | En el instante exacto de la fecha límite, confirmado | el mismo 409: es pesaje |
| myrefit-06 | En curso, confirmado | el mismo 409 |
| myrefit-07 | Finalizado | 200; la inscripción queda como está |
| myrefit-08 | En preparación | 200; la inscripción queda como está |
| myrefit-09 | En pesaje, baja a 38 kg y sigue encajando | 200; conserva su pesaje |
| myrefit-10 | Un torneo abierto y otro en pesaje, confirmado | 409 por el que está en pesaje, y no cambia nada |
| myrefit-11 | Ninguna categoría le queda, confirmado | se borra y sale en `withdrawn_category_ids` |
| myrefit-12 | En pesaje, ya no encajaba, y cambia solo el nombre | 200 |
| myrefit-13 | Un torneo en pesaje y otro en curso | 409 con el de la categoría de `id` menor |

## Dónde encaja: `list_my_athlete_eligible_categories`

Como `list_eligible_categories`, con dos diferencias: el atleta tiene que ser suyo, y un torneo en preparación no existe.

| Caso | Situación | Resultado |
|---|---|---|
| myfits-01 | Encaja en una de combate y en una de poomsae | las dos, por `id` y con todos sus datos |
| myfits-02 | Ya está inscrito en una | sale igual |
| myfits-03 | El torneo finalizó | 200 |
| myfits-04 | No encaja en ninguna | lista vacía |
| myfits-05 | El torneo está en preparación | 404 `Torneo no encontrado` |
| myfits-06 | El torneo no existe | 404 `Torneo no encontrado` |
| myfits-07 | El atleta es de otra cuenta y el torneo no existe | 404 `Atleta no encontrado` |
| myfits-08 | El atleta no es de ninguna | 404 `Atleta no encontrado` |
| myfits-09 | La ruta mal y falta `tournament_id` | 422 con los dos, primero la ruta |
| myfits-10 | El administrador | 403 |
| myfits-11 | Sin token | 401 |
| myfits-12 | Una mujer que cumple 10 el 31 de diciembre | las dos femeninas |
| myfits-13 | Un niño de 9 años | Festival |
