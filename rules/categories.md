# Categorías, sus inscritos y quién encaja

De dónde salen las categorías está en `rules/structure.md`; el nombre completo y los tipos, en `rules/data.md`; quién puede llamar cada operación, en `rules/access.md`; cómo se lee la consulta, en `rules/dates_and_numbers.md`.

## Sus datos

`id`, `tournament_id`, `discipline`, `gender`, `age_label`, `min_age`, `max_age`, `weight_label`, `min_weight`, `max_weight`, `rounds_to_win`, `area_id`, `grade_group_id`, `grade_group_name`, `name` (el nombre completo), `has_bracket` y `is_festival`. En Festival, el grupo y su nombre son `null`.

## Ver las categorías: `list_categories`

Una lista por `id`. Los filtros son opcionales y se suman: `tournament_id`, `grade_group_id`, `gender`, `discipline` y `has_registrants`. Quien no es `ADMIN` no ve las de un torneo en preparación.

`has_registrants` deja las que tienen algún inscrito, en cualquier estado de pesaje, o las que no tienen ninguno. A quien no es `ADMIN` eso le diría dónde hay inscritos, así que solo puede usarlo, con cualquier valor, junto con el `tournament_id` de un torneo en `WEIGH_IN`, `IN_PROGRESS` o `FINISHED`. Si no: 403 `La lista de inscritos se publica al cerrar las inscripciones`.

| Caso | Situación | Resultado |
|---|---|---|
| categories-01 | Sin filtros, sin token | las de todos los torneos que no están en preparación, por `id` |
| categories-02 | Sin filtros, un `ADMIN` | todas |
| categories-03 | Las de un torneo | solo esas |
| categories-04 | Las de un torneo que no existe | lista vacía |
| categories-05 | Las de un torneo en preparación, la mesa | lista vacía |
| categories-06 | Un grupo de grado | solo esas |
| categories-07 | `gender=female` y `discipline=poomsae` | las que cumplen los dos |
| categories-08 | `has_registrants=true`, en pesaje, sin token | las que tienen; un descalificado cuenta |
| categories-09 | `has_registrants=false`, en curso, sin token | las que no tienen |
| categories-10 | `has_registrants=true`, con las inscripciones abiertas, sin token | 403 |
| categories-11 | Lo mismo con `false` | 403 |
| categories-12 | Lo mismo, la mesa | 403 |
| categories-13 | Lo mismo, un `ADMIN` | 200 |
| categories-14 | `has_registrants=true` sin `tournament_id`, sin token | 403 |
| categories-15 | Lo mismo, un `ADMIN` | 200, de todos los torneos |
| categories-16 | `has_registrants=true` y un torneo que no existe, sin token | 403 |
| categories-17 | `has_registrants=true` y un torneo en preparación, sin token | 403 |
| categories-18 | Con las inscripciones abiertas, en el instante exacto de la fecha límite, `has_registrants=true`, sin token | 200 |
| categories-19 | Una de combate, una de Festival y una de poomsae, una con llave | cada una con todos sus datos |

## Ver una categoría: `get_category`

| Caso | Situación | Resultado |
|---|---|---|
| category-01 | De combate, con llave y área, sin token | 200 con todos sus datos |
| category-02 | De Festival | sin grupo, `is_festival` `true` |
| category-03 | De poomsae | sin peso en el nombre |
| category-04 | No existe | 404 `Categoría no encontrada` |
| category-05 | De un torneo en preparación, sin token | 404, el mismo texto |
| category-06 | Lo mismo, la mesa | 404, el mismo texto |
| category-07 | Lo mismo, un `ADMIN` | 200 |

## Ver los inscritos: `list_category_registrants`

Una lista por nombre del atleta y después por su `id`, con `athlete_id`, `name`, `club` (el nombre) y `weigh_in_status`. Los nombres se ordenan según `rules/data.md`. Nada más: nunca CI, fecha de nacimiento, peso ni estatura.

`FAILED_FIRST` y `SECOND_ALLOWED` salen `pending`, también a un `ADMIN`: mientras se decide el pesaje, solo se ve que falta.

Primero el 404, también si está en preparación y quien pide no es `ADMIN`. Después, si no es `ADMIN` y el torneo está en `REGISTRATION_OPEN`: 403 `La lista de inscritos se publica al cerrar las inscripciones`.

| Caso | Situación | Resultado |
|---|---|---|
| registrants-01 | En curso, sin token | 200, en orden |
| registrants-02 | Dos atletas con el mismo nombre | primero el de `id` menor |
| registrants-03 | Un inscrito en cada estado de pesaje | `pending` para tres; los demás, el suyo |
| registrants-04 | Lo mismo, un `ADMIN` | igual |
| registrants-05 | Nadie inscrito | lista vacía |
| registrants-06 | Inscripciones abiertas, sin token | 403 |
| registrants-07 | Lo mismo, la mesa | 403 |
| registrants-08 | Lo mismo, un `ADMIN` | 200 |
| registrants-09 | En el instante exacto de la fecha límite, sin token | 200 |
| registrants-10 | En preparación, sin token | 404 `Categoría no encontrada` |
| registrants-11 | No existe | 404, el mismo texto |
| registrants-12 | Atletas con CI, fecha de nacimiento, peso y estatura, sin token | no sale ninguno de los cuatro |

## Quién encaja: `list_eligible_athletes`

Una lista por nombre del atleta y después por su `id`, según `rules/data.md`. Están todos los que encajan, también los que ya están inscritos en esta o en otra categoría. Cada uno con `id`, `name`, `ci`, `birth_date`, `gender`, `grade`, `weight_kg`, `height_cm`, `club_id`, `account_id` y `club`, con `id` y `name`. Son datos privados: solo los ve un `ADMIN`.

Un atleta encaja si cumple todo:

- **Género:** el de la categoría.
- **Peso:** entre `min_weight` y `max_weight`, los dos incluidos; un `null` no limita.
- **Edad:** entre `min_age` y `max_age`, los dos incluidos; un `null` no limita. La edad es el año del torneo menos el año de nacimiento, sin mirar el día.
- **Grado:** dentro de su grupo, que va hasta el grado anterior al del grupo siguiente. Sin grupo, cualquiera.

| Caso | Situación | Resultado |
|---|---|---|
| eligible-01 | Varios encajan | 200, en orden y con todos sus datos |
| eligible-02 | De otro género | no sale |
| eligible-03 | Con el peso mínimo y con el máximo exactos | salen los dos |
| eligible-04 | A 0,1 kg de cada límite, por fuera | no salen |
| eligible-05 | Una categoría sin mínimo y otra sin máximo | la primera acepta a los livianos |
| eligible-06 | Lo mismo, la segunda | acepta a los pesados |
| eligible-07 | Nace el 31 de diciembre del año que cumple la edad mínima, y el 1 de enero del de la máxima | salen los dos |
| eligible-08 | Un año menos y un año más | no salen |
| eligible-09 | La última división, sin tope de edad | sale uno de 80 años |
| eligible-10 | El primer grado del grupo y el último | salen los dos |
| eligible-11 | El grado anterior al grupo y el primero del siguiente | no salen |
| eligible-12 | El último grupo | sale un `dan` |
| eligible-13 | Festival | cualquier grado y cualquier peso |
| eligible-14 | Poomsae | cualquier peso |
| eligible-15 | Uno ya inscrito aquí y otro inscrito en otra categoría | salen los dos |
| eligible-16 | Nadie encaja | lista vacía |
| eligible-17 | No existe | 404 `Categoría no encontrada` |
| eligible-18 | La mesa | 403 `No tienes permiso para esta acción`, sin ningún dato |
| eligible-19 | Sin token | 401 `No autenticado: falta el token de acceso`, sin ningún dato |
| eligible-20 | Dos atletas con el mismo nombre | primero el de `id` menor |
| eligible-21 | De un torneo en preparación | 200 |
| eligible-22 | El pesaje | 403, sin ningún dato |
