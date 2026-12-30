# Llaves de exhibición

Quien fue campeón sin pelear puede pelear una llave aparte. Es una llave sin categoría (`category_id` nulo), se gana con 2 rounds y no suma al podio ni al ranking.

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`; cómo se muestra un combate, en `rules/match_view.md`.

El caso con ★ no coincide con la API anterior a propósito, y las partidas grabadas no lo muestran: un nombre con medio emoji daba un error 500. Ahora es el 422 que ya dan las demás operaciones.

## Quién puede: `list_exhibition_candidates`

Los campeones con `without_fight` de `rules/medals.md`, por `id` de categoría. Cada uno trae `id`, `name`, `club_id`, `club_name`, `category_id`, `category_name` (el nombre completo) y `exhibition_brackets`: en cuántas llaves de exhibición de ese torneo está en la primera ronda. Quien es campeón sin pelea en dos categorías sale dos veces.

1. El torneo no existe: 404 `Torneo no encontrado`.
2. No empezó, también si está en preparación: 409 `Los resultados se conocen desde que empieza el torneo`.

| Caso | Situación | Resultado |
|---|---|---|
| candidate-01 | El único inscrito de la categoría 3, y el campeón automático de la 2 | los dos, primero el de la 2, con todos sus datos |
| candidate-02 | El rival se retiró | no sale |
| candidate-03 | Ganó peleando | no sale |
| candidate-04 | Oro de poomsae, uno de Festival y un único inscrito descalificado | ninguno |
| candidate-05 | Llave de 4 ganada con dos victorias automáticas | sale |
| candidate-06 | La final sigue pendiente | no sale |
| candidate-07 | Uno está en dos llaves, en la final de una y también en una de otro torneo; otro es campeón en dos categorías | cuentan solo las de este torneo, una vez cada una, y el repetido sale dos veces |
| candidate-08 | Torneo finalizado, un usuario del equipo con rol `ADMIN` | 200 |
| candidate-09 | Torneo en pesaje | 409 |
| candidate-10 | En preparación | 409, el mismo texto |
| candidate-11 | No existe | 404 |
| candidate-12 | La mesa | 403 |
| candidate-13 | Sin token | 401 |
| candidate-14 | Un `id` que no es un número | 422 `int_parsing` |
| candidate-15 | Atleta con CI, fecha de nacimiento, peso y estatura | no sale ninguno de los cuatro |
| candidate-16 | El torneo no tiene categorías | lista vacía |

## Armar una llave: `create_exhibition_bracket`

| Campo | Qué es |
|---|---|
| `athlete_ids` | obligatorio: 2 o más, sin repetir |
| `name` | de 1 a 60 letras, sin los espacios de los costados; puede faltar o ser nulo |
| `area_id` | el área a cuya cola van; puede faltar o ser nulo |

1. El torneo no existe: 404 `Torneo no encontrado`.
2. No está en curso: 409 `Las llaves de exhibición solo se arman y se borran con el torneo en curso`.
3. Alguno no es candidato de este torneo: 422 `No son campeones sin pelea de este torneo: Ana, 99`, con sus nombres en el orden en que llegaron. De quien no existe sale el `id`.
4. El área no existe o es de otro torneo: 422 `El área no existe en este torneo`.

**El sorteo** es el de `rules/draw.md`, con todos habilitados. Un atleta puede estar en varias llaves.

**El nombre**, si no llega, es `Exhibición N`. N empieza en la cantidad de nombres distintos que ya tienen las de este torneo, más uno, y sube hasta que ninguna se llame así. Un nombre enviado se puede repetir.

**La cola.** Los combates que nacen `PENDING` van por ronda y por `slot` al final de la cola del área, desde el número más alto más uno. Los pases directos no tienen área. Sin `area_id`, van al área del torneo con menos combates `PENDING` y sin rounds; con igual cantidad, a la de `id` menor.

Responde 201 con la llave, con la forma de `get_exhibition_bracket`.

| Caso | Situación | Resultado |
|---|---|---|
| newexhibition-01 | Dos campeones, sin nombre ni área | 201 con todos sus datos: `Exhibición 1`, en el área 1 |
| newexhibition-02 | Se arma con dos de los tres, y se ven los candidatos | esos dos tienen una llave más |
| newexhibition-03 | Tres | de 4: un pase directo sin área, y los otros dos combates en la cola, 1 y 2 |
| newexhibition-04 | Cinco | de 8: tres pases directos, y los otros cuatro en la cola, por ronda |
| newexhibition-05 | Con nombre, y espacios alrededor | 201, sin ellos |
| newexhibition-06 | Nombre y área nulos | como si no llegaran |
| newexhibition-07 | Ya hay una sola, `Exhibición 2` | se llama `Exhibición 3` |
| newexhibition-08 | Ya hay dos que se llaman `Gala` | se llama `Exhibición 2` |
| newexhibition-09 | Un nombre que ya tiene otra | 201 |
| newexhibition-10 | Con área, y su cola tiene el 2 y un terminado en el 7 | va en el 8, y los demás no cambian |
| newexhibition-11 | Sin área: la 1 tiene uno pendiente; la 2, dos en combate y uno terminado | va a la 2 |
| newexhibition-12 | Sin área, y empatan | va a la de `id` menor |
| newexhibition-13 | El área no existe | 422 |
| newexhibition-14 | El área es de otro torneo | 422, el mismo texto |
| newexhibition-15 | Uno que no existe, un candidato, quien perdió y quien ganó peleando | 422 `No son campeones sin pelea de este torneo: 99, Atleta 2, Atleta 1` |
| newexhibition-16 | Uno es campeón sin pelea de otro torneo | 422, con su nombre |
| newexhibition-17 | Uno no es candidato, y el área no existe | 422, el de los candidatos |
| newexhibition-18 | Torneo en pesaje | 409 |
| newexhibition-19 | Torneo finalizado, y uno no es candidato | 409, el mismo texto |
| newexhibition-20 | El torneo no existe | 404 |
| newexhibition-21 | Un solo atleta | 422 `too_short`, `Tiene que tener al menos 2 elementos` |
| newexhibition-22 | Ninguno | 422, igual |
| newexhibition-23 | Uno repetido | 422 `value_error`, `Un atleta no puede repetirse en la llave` |
| newexhibition-24 | Ids mal escritos, un nombre que no es texto y un área 0 | 422 con los cinco errores, y no dice que hay repetidos |
| newexhibition-25 | Nombre vacío | 422 `string_too_short` |
| newexhibition-26 | Nombre de 61 letras | 422 `string_too_long` |
| newexhibition-27 ★ | Un nombre con medio emoji | 422 `string_type`, `Tiene que ser un texto` |
| newexhibition-28 | `{}` | 422, falta `athlete_ids` |
| newexhibition-29 | La mesa | 403 |
| newexhibition-30 | Sin token | 401 |
| newexhibition-31 | Un usuario del equipo con rol `ADMIN`, dos del mismo club y campos de más | 201, y se ignoran |
| newexhibition-32 | Un JSON roto, sin token | 422 `json_invalid` |
| newexhibition-33 | El `id` del torneo mal escrito y un solo atleta | 422 con los dos errores |
| newexhibition-34 | Los dos ya están en otra llave, pendiente en el área 1 | 201, en el área 2 |
| newexhibition-35 | Se miró la pantalla en vivo, y después se armó | sale en su área |
| newexhibition-36 | Se arma, se pelea entera y se ven los candidatos | siguen siendo candidatos |
| newexhibition-37 | Un nombre de 60 emojis, con espacios alrededor | 201 |
| newexhibition-38 | Un nombre de solo espacios | 422 `string_too_short` |
| newexhibition-39 | Un solo atleta, con su `id` mal escrito | 422 `int_parsing` en ese `id`, y no dice que faltan |

## Verlas: `list_exhibition_brackets` y `get_exhibition_bracket`

La llave sale con la forma de `get_bracket`: `id`, `category_id` nulo, `tournament_id`, `name`, `size`, `generated_at` sin la `Z` y `matches` por `id`. La lista trae todas las del torneo, por `id`.

Son públicas. El torneo no existe, o está en preparación y no lo pide un `ADMIN`: 404 `Torneo no encontrado`. La llave no existe, es de una categoría, o su torneo está en preparación y no la pide un `ADMIN`: 404 `Llave de exhibición no encontrada`.

| Caso | Situación | Resultado |
|---|---|---|
| exhibitions-01 | Dos, una de categoría y una de otro torneo, sin token | las dos, por `id`, con sus combates |
| exhibitions-02 | No hay ninguna | lista vacía |
| exhibitions-03 | Se pide el otro torneo | solo la suya |
| exhibitions-04 | En preparación, sin token | 404 |
| exhibitions-05 | Lo mismo, la mesa | 404 |
| exhibitions-06 | Lo mismo, un `ADMIN` | 200 |
| exhibitions-07 | El torneo no existe | 404 |
| exhibitions-08 | Token vencido | 401 |
| exhibitions-09 | Un `id` que no es un número | 422 `int_parsing` |
| exhibitions-10 | Un descalificado en su categoría, con CI, fecha de nacimiento, peso y estatura | nadie sale descalificado, ni sale ninguno de los cuatro |
| exhibitions-11 | Torneo finalizado | 200 |
| exhibition-01 | De 2, peleada, sin token | 200, con los rounds en orden |
| exhibition-02 | De 4, con un pase directo | 200, con los tres combates |
| exhibition-03 | Es de una categoría | 404 |
| exhibition-04 | No existe | 404, el mismo texto |
| exhibition-05 | En preparación, sin token | 404, el mismo texto |
| exhibition-06 | Lo mismo, la mesa | 404, el mismo texto |
| exhibition-07 | Lo mismo, un `ADMIN` | 200 |
| exhibition-08 | Token inválido | 401 |
| exhibition-09 | Un `id` que no es un número | 422 `int_parsing` |
| exhibition-10 | Un descalificado en su categoría, con datos privados | nadie sale descalificado, ni salen sus datos |
| exhibition-11 | Torneo finalizado | 200 |

## Borrar una: `delete_exhibition_bracket`

1. No existe, o es de una categoría: 404 `Llave de exhibición no encontrada`.
2. El torneo no está en curso: 409 `Las llaves de exhibición solo se arman y se borran con el torneo en curso`.
3. Algún combate tiene rounds: 409 `La llave ya tiene rounds cargados: no se puede borrar`.

Se borran la llave, sus combates y las correcciones de esos combates. La cola de cada área donde había alguno se vuelve a numerar desde 1, en el mismo orden, también los terminados. Responde 204 sin cuerpo.

| Caso | Situación | Resultado |
|---|---|---|
| delexhibition-01 | De 4, en dos áreas | 204; esas dos colas se numeran desde 1 y la tercera no cambia |
| delexhibition-02 | Se borra y se pide | 404 |
| delexhibition-03 | Se borra y se pide la cola | sin sus combates |
| delexhibition-04 | Uno está en combate | 409, y no se borra |
| delexhibition-05 | Uno terminó peleando | 409, igual |
| delexhibition-06 | Uno terminó por retiro, sin rounds | 204 |
| delexhibition-07 | Lo mismo, y se había corregido | 204 |
| delexhibition-08 | Es de una categoría | 404, y no se borra nada |
| delexhibition-09 | No existe | 404 |
| delexhibition-10 | Torneo finalizado | 409 |
| delexhibition-11 | Torneo finalizado, y uno tiene un round | 409, el del torneo |
| delexhibition-12 | La mesa | 403, y no se borra |
| delexhibition-13 | Sin token | 401, y no se borra |
| delexhibition-14 | Un usuario del equipo con rol `ADMIN` | 204 |
| delexhibition-15 | Un `id` que no es un número | 422 `int_parsing` |
| delexhibition-16 | Es de una categoría, y el torneo finalizó | 404 |
| delexhibition-17 | Se miró la pantalla en vivo, y después se borró | ya no sale |
| delexhibition-18 | Sus combates no tienen área | 204 |
| delexhibition-19 | Se borra y se ven los candidatos | cuentan una llave menos |
| delexhibition-20 | Se borra y se pide la bitácora de uno de sus combates | 404 `Combate no encontrado` |
| delexhibition-21 | Uno se peleó, y se corrigió a retiro sin rounds | 204: ya no tiene rounds |
