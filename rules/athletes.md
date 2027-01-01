# Atletas: crear, ver y dónde encajan

Quién puede llamar cada operación está en `rules/access.md`: solo un `ADMIN`, porque salen datos de menores. La forma de los 422 está en `rules/validation.md` y `rules/fields.md`; cómo se leen fechas y pesos, en `rules/dates_and_numbers.md`; cómo se edita un atleta, en `rules/athlete_update.md`.

## Sus datos

`id`, `name`, `ci`, `birth_date`, `gender`, `grade`, `weight_kg`, `height_cm`, `club_id`, `account_id` y `club`, con `id` y `name`. Son los mismos que muestra `list_eligible_athletes`.

## Distinto de la API anterior

Los casos con ★ no coinciden con la API anterior a propósito, y las partidas grabadas no los muestran: un nombre o un CI con medio emoji daba un error 500. Ahora es el 422 que ya daba el equipo (`validation-53` de `rules/fields.md`).

## Comparar nombres

Para buscar y para avisar de un atleta parecido, los textos se comparan sin mayúsculas ni tildes: `perez` es igual a `PÉREZ`, y `nandu` a `Ñandú`. La `ß`, también mayúscula, cuenta como `ss`, y la `ς` como `σ`.

## Crear un atleta: `create_athlete`

| Campo | Qué acepta |
|---|---|
| `name` | texto de 1 a 120 caracteres, contados después de quitarle los espacios de los costados; se guarda recortado |
| `ci` | texto o `null`; opcional, si llega `has_no_ci` |
| `has_no_ci` | opcional; sí, no o `null`, que es no |
| `birth_date` | una fecha |
| `gender` | `male` o `female` |
| `grade` | uno de los once grados de `rules/structure.md` |
| `weight_kg` | el peso de una persona (`rules/dates_and_numbers.md`) |
| `height_cm` | opcional; entero de 50 a 250 o `null` |
| `club_id` | entero desde 1 |

El orden de la tabla es el del contrato. Un campo de más se ignora, también `account_id`: el atleta nace sin cuenta.

**CI.** Se le quitan los espacios de los costados y pasa a mayúsculas. Vacío es como `null`. Si no, son de 5 a 9 dígitos y, si acaso, un guion y dos dígitos o letras sin tilde: `1234567` o `1234567-1A`. Si no cumple: `value_error`, `El CI debe tener de 5 a 9 dígitos y, si corresponde, un complemento (ej. 1234567-1A)`, con `ctx` `{"error": {}}` e `input` tal como llegó.

**CI o declaración.** Un atleta se guarda con su CI, o con `has_no_ci`, que declara que no tiene: hay niños sin CI (Pacha, 2026-12-31). «Vacío» es `null`, `""` o solo espacios:

| `ci` | `has_no_ci` | Al crear | Al editar |
|---|---|---|---|
| con un CI | no | se guarda | se guarda |
| con un CI | sí | 422 `Si no tiene CI, deja el CI vacío` | igual |
| vacío | sí | se guarda `null` | se borra |
| vacío | no | 422 `Escribe el CI o marca que no tiene` | igual |
| no llega | sí | se guarda `null` | se borra |
| no llega | no | 422 `Escribe el CI o marca que no tiene` | el CI no cambia ni se mira |

Los dos 422 son `value_error` en `["body", "ci"]`, con `ctx` `{"error": {}}` e `input` tal como llegó `ci`, o `null` si no llegó. Salen junto con los de los demás campos, en el lugar de `ci`. Si `ci` o `has_no_ci` ya están mal por su cuenta, sale solo ese error. La declaración no se guarda ni se muestra: un `ci` `null` ya lo dice. Los atletas guardados antes sin CI no se tocan.

Después del formato, en este orden:

1. El club no existe: 404 `Club no encontrado`.
2. Otro atleta tiene ese CI: 409 `Ya existe un atleta con ese CI`. Muchos atletas pueden no tener.

Responde 201 con sus datos y tres listas: `similar_athlete_ids`, `moved_registrations` y `withdrawn_category_ids`. Al crear, las dos últimas van vacías.

**Parecidos.** `similar_athlete_ids` avisa de un posible repetido y no impide guardar. Son los `id`, de menor a mayor, de los otros atletas que nacieron el mismo día y se llaman igual, sin mirar mayúsculas, tildes ni espacios de más. Si los dos tienen CI, no se parecen: son dos personas.

| Caso | Situación | Resultado |
|---|---|---|
| newathlete-01 | Con todos los campos | 201 con todos sus datos, y queda guardado |
| newathlete-02 | Sin `ci` ni `height_cm`, y declara que no tiene CI | 201, los dos `null` |
| newathlete-03 | Con espacios alrededor del nombre y en medio | 201: se quitan solo los de los costados |
| newathlete-04 | CI ` 1234567-1a ` | se guarda `1234567-1A` |
| newathlete-05 | CI de solo espacios, y declara que no tiene | se guarda `null` |
| newathlete-06 | CI de 4 dígitos | 422 `value_error` |
| newathlete-07 | CI de 5 dígitos | 201 |
| newathlete-08 | CI de 9 dígitos con complemento | 201 |
| newathlete-09 | CI de 10 dígitos | 422 |
| newathlete-10 | Complemento de una letra | 422 |
| newathlete-11 | Complemento de tres letras | 422 |
| newathlete-12 | Con lugar de expedición, `1234567 LP` | 422 |
| newathlete-13 | CI que llega como número | 422 `string_type`, `Tiene que ser un texto` |
| newathlete-14 | El CI es de otro atleta | 409 |
| newathlete-15 | El CI es de otro, en minúsculas y con espacios | 409 |
| newathlete-16 | El mismo número con otro complemento | 201 |
| newathlete-17 | CI vacío, declara que no tiene, y otro atleta tampoco | se guarda `null` |
| newathlete-46 | CI `null`, y declara que no tiene | se guarda `null`, y la respuesta no trae `has_no_ci` |
| newathlete-47 | CI `null`, sin declararlo | 422 `Escribe el CI o marca que no tiene`, con `input` `null` |
| newathlete-48 | CI de solo espacios, y `has_no_ci` es no | 422, con los espacios en `input` |
| newathlete-49 | No llega ninguno de los dos | 422, con `input` `null`, y no se crea |
| newathlete-50 | No llega el CI, y `has_no_ci` es `null` | 422 |
| newathlete-51 | Un CI, y declara que no tiene | 422 `Si no tiene CI, deja el CI vacío`, con `input` como llegó |
| newathlete-52 | Un CI, y `has_no_ci` es no | 201 |
| newathlete-53 | No llega el CI, y `has_no_ci` es `"quizás"` | solo el 422 `bool_parsing` de `has_no_ci` |
| newathlete-54 | CI de 4 dígitos, y declara que no tiene | solo el 422 del formato del CI |
| newathlete-55 | Nombre vacío, CI vacío sin declararlo y peso 0 | los tres errores, en orden |
| newathlete-56 | El CI es un número, y `has_no_ci` una lista | 422 `string_type` y `bool_type`, en ese orden |
| newathlete-57 | No llega el CI, y `has_no_ci` es `"yes"` | 201: vale como sí |
| newathlete-18 | El club no existe | 404 |
| newathlete-19 | El club no existe y el CI es de otro | 404 |
| newathlete-20 | Estatura 250 | vale |
| newathlete-36 | Estatura `"50"`, un texto | vale 50 |
| newathlete-21 | Estatura 49 | 422 `Tiene que ser 50 o más` |
| newathlete-22 | Estatura 251 | 422 `Tiene que ser 250 o menos` |
| newathlete-23 | Peso `40.05` | 422 `value_error` |
| newathlete-41 | Peso 0 | 422 `greater_than`, `Tiene que ser mayor que 0` |
| newathlete-42 | Peso 0,1 | 201 |
| newathlete-43 | Peso 300 | 201 |
| newathlete-44 | Peso 300,1 | 422 `less_than_equal`, `Tiene que ser 300 o menos` |
| newathlete-45 | Peso 300,15 | 422, solo `less_than_equal` |
| newathlete-24 | Falta todo: `{}` | 422 con los seis obligatorios y el de `ci`, en orden |
| newathlete-25 | Los ocho campos mal, sin `has_no_ci` | 422 con los ocho, en orden |
| newathlete-26 | Todos en `null` | 422 por los seis obligatorios y por `ci` |
| newathlete-27 | `club_id` 0 | 422 `Tiene que ser 1 o más` |
| newathlete-28 | Llegan `id` y `account_id` | 201: se ignoran y nace sin cuenta |
| newathlete-29 | La mesa | 403 `No tienes permiso para esta acción` |
| newathlete-30 | Sin token | 401 `No autenticado: falta el token de acceso` |
| newathlete-40 | El pesaje | 403, el mismo texto que la mesa |
| newathlete-31 | Un usuario del equipo con rol `ADMIN` | 201 |
| newathlete-32 ★ | Un nombre con medio emoji, `"\ud800"` | 422 `string_type` |
| newathlete-33 ★ | Un CI con medio emoji | 422 `string_type`, no `value_error` |
| newathlete-34 | Un JSON roto, sin token | 422 `json_invalid` |
| newathlete-37 | Un nombre de 120 emojis, con espacios alrededor | 201: cada emoji es un carácter |
| newathlete-38 | Un nombre de 121 caracteres | 422 `string_too_long`, `Puede tener hasta 120 caracteres` |
| newathlete-39 | Un nombre de solo espacios | 422 `string_too_short`, `No puede quedar vacío` |
| newathlete-35 | Un CI con dígitos de otro alfabeto | 422 `value_error` |

| Caso | Hay otro atleta | `similar_athlete_ids` |
|---|---|---|
| similar-01 | Mismo nombre con otras mayúsculas, tildes y espacios, y mismo día | sale |
| similar-02 | Mismo nombre, un día después | no sale |
| similar-03 | Mismo día, otro nombre | no sale |
| similar-04 | Los dos tienen CI, distintos | no sale |
| similar-05 | Solo el que ya estaba tiene CI | sale |
| similar-06 | Solo el nuevo tiene CI | sale |
| similar-07 | Varios parecidos | todos, por `id` |
| similar-08 | De otro club, con otro género y otro peso | sale |
| similar-09 | `Strauß` y `STRAUSS` | sale |
| similar-11 | `STRAUẞ`, con la `ß` mayúscula, y `Strauß` | sale |
| similar-10 | Su nombre es solo una parte del nuevo | no sale |

## Ver los atletas: `list_athletes`

Una lista por nombre y después por `id`, en el orden de `rules/data.md`, cada uno con sus datos.

Con `q` solo salen los que tienen ese texto en cualquier parte del nombre o del CI, comparado como dice «Comparar nombres». A `q` se le quitan los espacios de los costados, no los de en medio. Si falta o queda vacío, salen todos.

| Caso | Situación | Resultado |
|---|---|---|
| athletes-01 | Sin `q` | todos, en orden y con todos sus datos |
| athletes-02 | Dos con el mismo nombre | primero el de `id` menor |
| athletes-03 | `q=perez` | `Ana Pérez` y `PEREZ Luis` |
| athletes-04 | `q=PÉREZ` | los mismos |
| athletes-05 | `q=ñandu` | encuentra `Nandú` |
| athletes-06 | Un pedazo del CI | el que lo tiene |
| athletes-07 | `q=-1a`, el complemento en minúsculas | lo encuentra |
| athletes-08 | `q=`, vacío | todos |
| athletes-09 | Solo espacios | todos |
| athletes-10 | Con espacios alrededor | como sin ellos |
| athletes-11 | Dos espacios en medio y el nombre tiene uno | no sale |
| athletes-12 | Nadie lo tiene | lista vacía |
| athletes-13 | `%` | es una letra, no un comodín: lista vacía |
| athletes-21 | `_` | igual |
| athletes-14 | No hay atletas | lista vacía |
| athletes-15 | La mesa | 403 `No tienes permiso para esta acción`, sin ningún dato |
| athletes-16 | Sin token | 401 `No autenticado: falta el token de acceso`, sin ningún dato |
| athletes-17 | El pesaje | 403, sin ningún dato |
| athletes-18 | Un usuario del equipo con rol `ADMIN` | 200 |
| athletes-19 | El nombre de su club | no se busca ahí: lista vacía |
| athletes-20 | `q=strauss` | encuentra `Strauß` |
| athletes-22 | `q` llega dos veces | vale el último |
| athletes-23 | El final del nombre y el comienzo del CI | lista vacía: se busca en cada uno por separado |
| athletes-24 | `q=null`, y varios no tienen CI | lista vacía |

## Ver un atleta: `get_athlete`

| Caso | Situación | Resultado |
|---|---|---|
| athlete-01 | Con CI, estatura y cuenta | 200 con todos sus datos |
| athlete-02 | Sin ninguno de los tres | 200, los tres `null` |
| athlete-03 | No existe | 404 `Atleta no encontrado` |
| athlete-04 | La mesa | 403 `No tienes permiso para esta acción`, sin ningún dato |
| athlete-05 | Sin token | 401 `No autenticado: falta el token de acceso`, sin ningún dato |
| athlete-06 | El pesaje | 403, sin ningún dato |
| athlete-07 | La mesa, y no existe | 403 |
| athlete-08 | Un usuario del equipo con rol `ADMIN` | 200 |
| athlete-09 | Su `id` no es el de su club | 200, y `club` es el suyo |

## Dónde encaja: `list_eligible_categories`

Las categorías del torneo `tournament_id` en las que encaja el atleta, por `id` y con los datos de `rules/categories.md`. Encajar es lo que dice «Quién encaja» de ese archivo. No importa el estado del torneo ni si ya está inscrito.

`tournament_id` es obligatorio: si falta, `missing` con `loc` `["query", "tournament_id"]` e `input` `null`. Primero se mira si existe el atleta y después el torneo.

| Caso | Situación | Resultado |
|---|---|---|
| fits-01 | Encaja en una de combate y en una de poomsae | las dos, por `id` y con todos sus datos |
| fits-02 | Pesa el máximo de una y la siguiente empieza 0,1 kg más arriba | la primera |
| fits-03 | Pesa 0,1 kg más | la segunda |
| fits-04 | Tiene 9 años: nació el 1 de enero | Festival |
| fits-05 | Cumple 10 el 31 de diciembre del año del torneo | la división que empieza en 10 |
| fits-06 | Su grado es el último de un grupo | ese grupo, no el siguiente |
| fits-07 | Su grado es el primero del siguiente | el siguiente |
| fits-08 | Otro torneo tiene categorías donde también encaja | no salen |
| fits-09 | Ya está inscrito en una | sale igual |
| fits-10 | No encaja en ninguna | lista vacía |
| fits-11 | El torneo está en preparación | 200 |
| fits-12 | El torneo finalizó | 200 |
| fits-13 | No existe el atleta ni el torneo | 404 `Atleta no encontrado` |
| fits-14 | No existe el torneo | 404 `Torneo no encontrado` |
| fits-15 | Falta `tournament_id` | 422 `missing` |
| fits-16 | La ruta y la consulta mal | 422 con los dos, primero la ruta |
| fits-17 | La mesa | 403 `No tienes permiso para esta acción` |
| fits-20 | El pesaje | 403, el mismo texto |
| fits-18 | Sin token | 401 `No autenticado: falta el token de acceso` |
| fits-19 | Los grupos de grado están guardados en otro orden que el de `position` | vale `position` |
