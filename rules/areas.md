# Áreas de competición

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`; la cola de cada área, en `rules/queues.md`.

Un área tiene `id`, `tournament_id`, `name` y `color`. Un torneo nace con dos. Se crean, se editan, se borran y se asignan en cualquier estado del torneo.

Los casos con ★ no coinciden con la API anterior a propósito, y las partidas grabadas no los muestran: un nombre o un color con medio emoji daba un error 500. Ahora es el 422 que ya daban las demás operaciones (`validation-53`).

## Ver las áreas: `list_areas`

| Caso | Situación | Resultado |
|---|---|---|
| areas-01 | Las de un torneo en curso, sin token | solo las suyas, por `id` y no por nombre, con sus cuatro datos |
| areas-02 | No tiene ninguna | lista vacía |
| areas-03 | El torneo no existe | 404 `Torneo no encontrado` |
| areas-04 | En preparación, sin token | 404, el mismo texto |
| areas-05 | En preparación, la mesa | 404, el mismo texto |
| areas-06 | En preparación, un `ADMIN` | 200 |
| areas-07 | Token vencido | 401 `El token venció; inicia sesión de nuevo` |
| areas-08 | Un `id` que no es un número | 422 `int_parsing` |

## Crear un área: `create_area`

- `name`: de 1 a 60 caracteres, contados después de quitarle los espacios de los costados. Se guarda recortado.
- `color`: `#` y seis cifras hexadecimales, en mayúsculas o minúsculas. Se guarda como llegó, sin recortar. Si no: 422 `string_pattern_mismatch`, `No tiene el formato esperado`, con `ctx` `{"pattern": "^#[0-9A-Fa-f]{6}$"}`.

El nombre no puede ser igual al de otra área del mismo torneo: 409 `Ya hay un área con ese nombre en el torneo`. Se compara como los clubes de `rules/clubs.md`, sin mirar mayúsculas, tildes ni espacios de más: `Área 1`, `área 1` y `AREA  1` son la misma área (Pacha, 2026-12-31). Las que ya estaban guardadas no se tocan. Un campo de más se ignora. Responde 201 con el área. Empieza con la cola vacía: no recibe combates sola.

| Caso | Situación | Resultado |
|---|---|---|
| newarea-01 | Todo bien, con el torneo en curso | 201, queda guardada y ningún combate cambia de área |
| newarea-02 | Nombre con espacios alrededor | 201, y se guarda sin ellos |
| newarea-03 | El nombre ya existe en el torneo | 409 |
| newarea-04 | Lo mismo, con espacios alrededor | 409 |
| newarea-05 | Ya existe con otra mayúscula | 409 |
| newarea-30 | Ya existe sin esa tilde | 409 |
| newarea-31 | Ya existe, y llega con más espacios en medio | 409 |
| newarea-32 | Empieza igual que otra, `Tatami A 2` | 201 |
| newarea-06 | Ya existe en otro torneo | 201 |
| newarea-07 | 60 emojis, con espacios alrededor | 201 |
| newarea-08 | 61 caracteres | 422 `string_too_long`, `Puede tener hasta 60 caracteres` |
| newarea-09 | Solo espacios | 422 `string_too_short`, `No puede quedar vacío` |
| newarea-10 | Color `#abCDef` | 201, y se guarda igual |
| newarea-11 | Color sin `#` | 422 `string_pattern_mismatch` |
| newarea-12 | Color `#123` | 422, igual |
| newarea-13 | Color `#12345g` | 422, igual |
| newarea-14 | Color `#1234567` | 422, igual |
| newarea-15 | Color con un espacio delante | 422, igual |
| newarea-16 | Color con un salto de línea al final | 422, igual |
| newarea-17 | `null` y un número | 422 `string_type` en los dos campos |
| newarea-18 | `{}` | 422 `missing` en los dos campos |
| newarea-19 | El torneo no existe | 404 `Torneo no encontrado` |
| newarea-20 | El torneo no existe y el color está mal | 422 |
| newarea-21 | En preparación | 201 |
| newarea-22 | Con las inscripciones abiertas | 201 |
| newarea-23 | Finalizado | 201 |
| newarea-24 | Llegan también `id` y `tournament_id` | 201: se ignoran |
| newarea-25 | La mesa | 403 `No tienes permiso para esta acción` |
| newarea-26 | Sin token | 401 `No autenticado: falta el token de acceso` |
| newarea-27 | Un usuario del equipo con rol `ADMIN` | 201 |
| newarea-28 | Un JSON roto, sin token | 422 `json_invalid` |
| newarea-29 ★ | Un nombre y un color con medio emoji | 422 `string_type` en los dos, `Tiene que ser un texto` |

## Editar un área: `update_area`

Cambia `name`, `color` o los dos, con las mismas reglas que al crear. El nombre que el área ya tenía, letra por letra, vale aunque de antes haya otra casi igual: así se le puede cambiar el color. Lo que no llega no cambia. Responde 200 con el área.

Un `null` no es un error de formato. Se mira después de buscar el área: 422 con el texto `Estos campos no pueden quedar vacíos: ` y los nombres de los campos, en el orden del contrato, separados por coma.

| Caso | Situación | Resultado |
|---|---|---|
| editarea-01 | Nombre nuevo, con espacios alrededor | 200, se guarda sin ellos y el color no cambia |
| editarea-02 | Solo el color | 200, y el nombre no cambia |
| editarea-03 | Los dos | 200 |
| editarea-04 | `{}` | 200 y no cambia nada |
| editarea-05 | `name` `null` y un color nuevo | 422 `Estos campos no pueden quedar vacíos: name`, y no cambia nada |
| editarea-06 | `color` y `name` en `null`, en ese orden | 422 `Estos campos no pueden quedar vacíos: name, color` |
| editarea-07 | `null` en un área que no existe | 404 `Área no encontrada` |
| editarea-08 | El nombre que ya tenía | 200 |
| editarea-09 | El de otra área del torneo, y un color nuevo | 409 `Ya hay un área con ese nombre en el torneo`, y no cambia nada |
| editarea-10 | El de otra área, con otra mayúscula, y un color nuevo | 409, y no cambia nada |
| editarea-24 | El de otra área, con otra tilde, y un color nuevo | 409, y no cambia nada |
| editarea-25 | El de otra área, con más espacios en medio, y un color nuevo | 409, y no cambia nada |
| editarea-26 | El suyo, con otras mayúsculas, tildes y espacios en medio | 200, y se guarda como llegó |
| editarea-27 | El que ya tenía, con espacios alrededor, y un color nuevo; de antes hay otra casi igual | 200 |
| editarea-28 | El suyo con otra mayúscula; de antes hay otra casi igual | 409, y no cambia nada |
| editarea-29 | Solo el color; de antes hay otra casi igual | 200 |
| editarea-11 | El de un área de otro torneo | 200 |
| editarea-12 | No existe | 404 `Área no encontrada` |
| editarea-13 | No existe, y el nombre está vacío | 422 `string_too_short` |
| editarea-14 | Color mal escrito | 422 `string_pattern_mismatch` |
| editarea-15 | Torneo finalizado | 200 |
| editarea-16 | Llega un campo de más, `tournament_id` | 200 y no cambia nada |
| editarea-17 | La mesa | 403 `No tienes permiso para esta acción` |
| editarea-18 | Sin token | 401 `No autenticado: falta el token de acceso` |
| editarea-19 | Un usuario del equipo con rol `ADMIN` | 200 |
| editarea-20 | Un JSON roto, sin token | 422 `json_invalid` |
| editarea-21 ★ | Un nombre con medio emoji | 422 `string_type`, `Tiene que ser un texto` |
| editarea-22 | 61 caracteres | 422 `string_too_long` |
| editarea-23 | En preparación | 200 |

## Borrar un área: `delete_area`

Responde 204 sin cuerpo. Primero se busca el área; después, en este orden:

1. Es la única del torneo: 409 `No se puede borrar la única área del torneo`.
2. Tiene un combate con rounds y sin terminar: 409 `El área tiene un combate en curso: no se puede borrar`.

Si se puede:

1. Las categorías que la tenían quedan sin área.
2. Sus combates terminados quedan sin área y sin número.
3. Los pendientes se reparten por llave, también las de exhibición. Las llaves van en el orden en que aparece su primer pendiente en la cola. Los pendientes de cada una pasan juntos, en el mismo orden, al final de la cola del área con menos carga; con igual carga, la de `id` menor. La carga son los combates pendientes sin rounds, y suma los que se acaban de pasar.
4. La categoría de esa llave queda con el área nueva solo si no tiene ninguna: porque era la borrada, o porque ya no tenía. Si tiene asignada otra, la conserva.

La fase y las marcas de inspección se conservan.

| Caso | Situación | Resultado |
|---|---|---|
| delarea-01 | Es la única del torneo; otro torneo tiene más | 409, y sigue |
| delarea-02 | En preparación, con una categoría en esa área y otra en otra | 204; la primera queda sin área y la segunda no cambia |
| delarea-03 | Después de borrarla | ya no sale en la lista |
| delarea-04 | Tiene un combate con rounds | 409, y no cambia nada |
| delarea-05 | Es la única y tiene un combate con rounds | el 409 de la única |
| delarea-06 | Las otras dos tienen 2 y 1 pendientes | sus combates van al final de la de 1, en el mismo orden |
| delarea-07 | Las otras dos tienen la misma carga | van a la de `id` menor |
| delarea-08 | Dos llaves de 2 pendientes, y las otras áreas vacías | una a cada área: la segunda ya cuenta la carga de la primera |
| delarea-09 | Dos llaves intercaladas en la cola | cada una pasa junta; elige primero la que aparece antes, aunque su categoría tenga `id` mayor |
| delarea-10 | Otra área tiene un combate con rounds y dos terminados; la otra, un pendiente | la primera tiene carga 0 y los recibe, después de todos los que tenía |
| delarea-11 | Un pendiente llamado y uno listo | conservan la fase y las marcas |
| delarea-12 | Un terminado y un pendiente | el terminado queda sin área ni número |
| delarea-13 | Una llave de exhibición | pasa entera, y cuenta como carga |
| delarea-14 | Una categoría sin pendientes, con el torneo en curso | queda sin área |
| delarea-15 | Un pendiente de una categoría que tiene otra área | el combate pasa al área con menos carga, y la categoría conserva la suya |
| delarea-16 | Una llave con pendientes aquí y en otra área | solo pasan los de aquí |
| delarea-17 | Un área de otro torneo está vacía | no recibe nada |
| delarea-18 | No existe | 404 `Área no encontrada` |
| delarea-19 | La mesa | 403 `No tienes permiso para esta acción`, y no cambia nada |
| delarea-20 | Sin token | 401 `No autenticado: falta el token de acceso`, y no cambia nada |
| delarea-21 | Un usuario del equipo con rol `ADMIN` | 204 |
| delarea-22 | Torneo finalizado | 204 |
| delarea-23 | Un `id` que no es un número | 422 `int_parsing` |
| delarea-24 | Dos llaves, y la otra área que queda es una sola | las dos van ahí, una detrás de la otra |
| delarea-25 | La segunda llave de la cola tiene más pendientes que la primera | igual elige primero la primera |
| delarea-26 | Un terminado que tiene rounds | no cuenta como en combate: 204 |
| delarea-27 | Un pendiente de una categoría sin área asignada | la categoría queda con el área que recibe ese combate |
