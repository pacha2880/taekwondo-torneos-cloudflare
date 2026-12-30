# Estructura de categorías

Un torneo tiene grupos de grado, divisiones de edad y límites de peso. De ahí salen todas sus categorías. Los campos y los 422 de formato siguen `rules/validation.md`, `rules/fields.md` y `rules/dates_and_numbers.md`.

Los casos con ★ son distintos de la API anterior a propósito: `rules/dates_and_numbers.md` dice cuáles y por qué.

## Cómo se arma

- **Grupos de grado**, por `position` desde 0. Cada uno va desde su `from_grade` hasta el grado anterior al del grupo siguiente; el último, hasta `dan`. Los grados, de menor a mayor: `kup_10`, `kup_9`, `kup_8`, `kup_7`, `kup_6`, `kup_5`, `kup_4`, `kup_3`, `kup_2`, `kup_1`, `dan`.
- **Divisiones de edad**, por `position` desde 0. Cada una va desde su `from_age` hasta un año antes de la siguiente; la última no tiene tope. La de `position` 0 es Festival, de 0 a 9 años: es fija y no se envía.
- **Límites de peso** de cada división y género, por `position` desde 0. Con N límites hay N + 1 categorías, y sin límites, una.

### Peso de cada categoría

| `weight_position` | `min_weight` | `max_weight` | `weight_label` |
|---|---|---|---|
| única, sin límites | `null` | `null` | `Todos los pesos` |
| la primera | `null` | su límite | `Hasta 26 kg` |
| del medio | el límite anterior más 0,1 | su límite | `26.1–29 kg` |
| la última | el último límite más 0,1 | `null` | `Más de 56 kg` |

El mínimo se redondea a un decimal. Los números van con punto y sin ceros de más, y la raya es `–`.

### Categorías y su orden

Se crean en este orden, y así quedan sus `id`:

1. **Combate:** por división de edad; dentro, por grupo de grado; dentro, `male` y después `female`; dentro, por peso. Festival no tiene grupo ni límites: son dos categorías con `grade_group_id` `null`.
2. **Poomsae:** por división de edad, sin Festival; dentro, por grupo; dentro, `male` y después `female`. Sin peso: `weight_position`, `min_weight` y `max_weight` `null`, y `Todos los pesos`.

`age_label`, `min_age` y `max_age` salen de la división. `rounds_to_win` nace en 2 y `area_id`, en `null`.

## La inicial

La que lleva todo torneo nuevo. Sin mínimos de poomsae.

| Grupo | Desde |
|---|---|
| Principiantes | `kup_10` |
| Novatos | `kup_5` |
| Avanzados | `kup_1` |

| División | Desde | Límites `male` | Límites `female` |
|---|---:|---|---|
| Festival | 0 | | |
| Infantil | 10 | 26, 29, 32, 35, 38, 41, 44, 47, 50, 53, 56 | los mismos |
| Cadete | 12 | 33, 37, 41, 45, 49, 53, 57, 61, 65 | 29, 33, 37, 41, 44, 47, 51, 55, 59 |
| Junior | 15 | 48, 55, 63, 73 | 44, 49, 55, 63 |
| Mayores | 18 | 58, 68, 80 | 49, 57, 67 |
| Senior | 30 | 58, 68, 80 | 49, 57, 67 |

En la base se guardan por grupo, por división y, los límites, por división: primero los `male` y después los `female`.

## Ver la estructura: `get_category_structure`

- `grade_groups`: `id`, `name`, `from_grade`, `to_grade`, `poomsae_min_gold`, `poomsae_min_silver` y `poomsae_min_bronze`.
- `age_divisions`: `id`, `name`, `from_age`, `to_age` (`null` en la última), `has_weight_divisions` y `weight_limits`, con `male` y `female`. `has_weight_divisions` es `false` solo en Festival, aunque otra no tenga límites.

| Caso | Situación | Resultado |
|---|---|---|
| structure-01 | Dos grupos, tres divisiones y límites, sin token | 200 con todo |
| structure-02 | Guardados en otro orden que el de `position` | salen por `position` |
| structure-03 | Un solo grupo | de `kup_10` a `dan` |
| structure-04 | Una división sin límites que no es Festival | `has_weight_divisions` `true` y las dos listas vacías |
| structure-05 | No existe | 404 `Torneo no encontrado` |
| structure-06 | En preparación, sin token | 404, el mismo texto |
| structure-07 | En preparación, un `ADMIN` | 200 |

## Reemplazar la estructura: `update_category_structure`

Llegan `grade_groups` y `age_divisions`, los dos obligatorios, en orden. Un campo de más se ignora.

| Campo | Qué acepta |
|---|---|
| `grade_groups[].id` | entero, opcional o `null`: el de un grupo que ya existe |
| `grade_groups[].name` | texto de hasta 60 caracteres, contados como llega; puede venir vacío: lo mira una regla |
| `grade_groups[].from_grade` | uno de los once grados |
| `grade_groups[].poomsae_min_gold`, `poomsae_min_silver`, `poomsae_min_bronze` | puntaje, opcional o `null` |
| `age_divisions[].id` y `name` | como en los grupos |
| `age_divisions[].from_age` | entero hasta 120, sin mínimo propio |
| `age_divisions[].weight_limits` | objeto con `male` y `female`, los dos obligatorios: listas de 0 a 30 pesos |

`loc` lleva el camino entero: `["body", "age_divisions", 0, "weight_limits", "male", 3]`.

En la consulta, `validate_only` es sí o no; si falta, no.

### Comprobaciones

En este orden. El primero que falla responde y no se guarda nada. Donde dice «Nombre» va el que llegó, sin recortar; al comparar nombres se recortan.

1. 404 `Torneo no encontrado`.
2. No está en `DRAFT`: 409 `La estructura de categorías solo se cambia con el torneo en preparación`.
3. Los demás son 422 con un texto:

| Orden | Qué falla | `detail` |
|---:|---|---|
| 1 | no hay grupos | `Tiene que haber al menos un grupo de grado` |
| 2 | un grupo con el nombre vacío o de solo espacios | `Hay grupos de grado sin nombre` |
| 3 | dos grupos con el mismo nombre; cuentan las mayúsculas y las tildes | `Hay grupos de grado con el mismo nombre: Avanzados, Novatos`, recortados, en orden y una vez cada uno |
| 4 | un `id` de grupo repetido | `Hay grupos de grado repetidos` |
| 5 | un `id` que no es de un grupo de este torneo | `Estos ids de grupos de grado no son de este torneo: 1, 99`, de menor a mayor |
| 6 | el primero no empieza en `kup_10` | `El primer grupo de grado tiene que empezar en 10mo Kup` |
| 7 | uno no empieza en un grado mayor que el anterior | `El grupo «Nombre» tiene que empezar en un grado mayor que «Nombre del anterior»` |
| 8 | los mínimos de un grupo, sin contar los `null`, suben de oro a plata a bronce; iguales vale | `Los mínimos de poomsae de «Nombre» no pueden ir de menor a mayor: oro, plata y bronce` |
| 9 | el último no es el último que ya tenía, con su `id` | `El último grupo («Nombre guardado») no se puede quitar: tiene que seguir último, con su id` |
| 10 | no hay divisiones | `Tiene que haber al menos una división de edad después de Festival` |
| 11 | una división sin nombre | `Hay divisiones de edad sin nombre` |
| 12 | dos con el mismo nombre | `Hay divisiones de edad con el mismo nombre: ` y los nombres |
| 13 | una se llama Festival, sin importar las mayúsculas | `Festival es fijo: no se envía en la estructura` |
| 14 | un `id` de división repetido | `Hay divisiones de edad repetidos` |
| 15 | un `id` que no es de una división de este torneo, o es el de Festival | `Estos ids de divisiones de edad no son de este torneo: ` y los `id` |
| 16 | la primera no empieza en 10 | `La primera división de edad tiene que empezar en 10 (Festival llega hasta 9)` |
| 17 | una no empieza en una edad mayor que la anterior | `La división «Nombre» tiene que empezar en una edad mayor que «Nombre del anterior»` |
| 18 | en cada división, primero `male` y después `female`: un peso que no es mayor que 0, o que no es mayor que el anterior | `Los pesos masculinos de «Nombre» tienen que ser positivos, de menor a mayor y sin repetir`, o `femeninos` |

Las reglas 7, 8, 17 y 18 miran todos los elementos, uno por uno, antes de pasar a la siguiente.

### Cómo se guarda

- Un grupo o una división con `id` conserva su fila y toma lo que llegó, también los mínimos que faltan, que quedan `null`. Sin `id` se crea. Los que no llegaron se borran con sus categorías. Los nombres se guardan recortados.
- Los límites de peso se borran y se crean otra vez, siempre, en el orden de «La inicial».
- Una categoría es la misma si coinciden su grupo, género, división, `weight_position` y modalidad. Conserva su `id`, su `area_id` y su `rounds_to_win`, y toma los pesos, las edades y los nombres nuevos. Las que ya no corresponden se borran, y las que faltan se crean en el orden de arriba.

Responde 200 con la estructura, como en `get_category_structure`, y `categories`: las que quedan, por `id`, con `discipline`, `grade_group_name`, `gender`, `age_label` y `weight_label`.

Con `validate_only` hace lo mismo y responde lo mismo, pero no guarda nada. Los `id` de lo nuevo son los que tocarían en ese momento.

| Caso | Situación | Resultado |
|---|---|---|
| replace-01 | La misma que ya tenía | 200; categorías con los mismos `id`, y límites con `id` nuevos |
| replace-02 | Un límite más al final | las que estaban conservan su `id` y se crea una |
| replace-03 | Un límite más al principio | la primera conserva su `id` y toma los pesos nuevos |
| replace-04 | Sin límites donde había | queda la primera, con `Todos los pesos` |
| replace-05 | Un grupo nuevo antes del último | se crean sus categorías, con `id` nuevos |
| replace-06 | Falta un grupo | se borran sus categorías |
| replace-07 | Una división nueva al final | la que era última pasa a tener tope |
| replace-08 | Falta una división | se borran sus categorías, también las de poomsae |
| replace-09 | Cambian de nombre un grupo y una división, con espacios alrededor | se guardan recortados, y cambia el nombre de sus categorías |
| replace-10 | Dos grupos cambian de lugar entre sí | cada uno conserva su `id` y sus categorías |
| replace-11 | Una categoría con área y `rounds_to_win` 3 | los conserva |
| replace-12 | Los mínimos que un grupo tenía no llegan | quedan `null` |
| replace-13 | `validate_only=true` y después se pide la estructura | la de antes |
| replace-14 | `validate_only=true` con una estructura nueva | la misma respuesta que al guardar |
| replace-15 | `validate_only=false` | se guarda |
| replace-16 | Un torneo recién creado con dos grupos y una división | quedan sus categorías, sin tocar las de otro torneo |
| replace-17 | No existe, y no hay grupos | 404 |
| replace-18 | Las inscripciones están abiertas, y no hay grupos | 409 |
| replace-19 | Lo mismo, con `validate_only=true` | 409 |
| replace-20 | Sin grupos ni divisiones | la 1 |
| replace-21 | Un grupo con nombre de solo espacios | la 2 |
| replace-22 | `Básicos` y ` Básicos ` | la 3 |
| replace-23 | Se repiten dos nombres | la 3 con los dos, en orden |
| replace-24 | `Básicos` y `básicos` | 200 |
| replace-25 | Dos grupos con el mismo `id` | la 4 |
| replace-26 | Un `id` que no existe y el de un grupo de otro torneo | la 5 con los dos, de menor a mayor |
| replace-27 | El primero empieza en `kup_9` | la 6 |
| replace-28 | Dos grupos empiezan en el mismo grado | la 7 |
| replace-29 | Mínimos 7 de oro y 8 de plata | la 8 |
| replace-30 | Mínimos 7 de oro y 8 de bronce, sin plata | la 8 |
| replace-31 | Mínimos iguales | 200 |
| replace-32 | Falta el último grupo | la 9 |
| replace-33 | El último llega sin `id` | la 9 |
| replace-34 | Sin divisiones | la 10 |
| replace-35 | Una división sin nombre | la 11 |
| replace-36 | Dos divisiones con el mismo nombre | la 12 |
| replace-37 | Una se llama ` FESTIVAL ` | la 13 |
| replace-38 | Dos divisiones con el mismo `id` | la 14 |
| replace-39 | Una lleva el `id` de Festival | la 15 |
| replace-40 | La primera empieza en 11 | la 16 |
| replace-41 | La primera empieza en 9 | la 16 |
| replace-42 | Dos divisiones empiezan en la misma edad | la 17 |
| replace-43 | Un peso 0 | la 18, `masculinos` |
| replace-44 | Dos pesos iguales en `female` | la 18, `femeninos` |
| replace-45 | Pesos que bajan, en los dos géneros | la 18, `masculinos` |
| replace-46 | Falla la 8 en el primer grupo y la 7 en el último | la 7: se mira antes en todos |
| replace-47 | Falla la 9 y no hay divisiones | la 9 |
| replace-48 | 30 pesos | 200 |
| replace-49 | 31 pesos | 422 `too_long`, `Puede tener hasta 30 elementos` |
| replace-50 | Un nombre de 60 caracteres y un espacio | 422 `string_too_long`: se cuenta como llega |
| replace-51 | Una edad de 120 | 200 |
| replace-52 | Una edad de 121 | 422 `less_than_equal`, `Tiene que ser 120 o menos` |
| replace-53 | `KUP_10`, en mayúsculas | 422 `enum` con los once grados |
| replace-54 | Falta `female` | 422 `missing`; `input` es `weight_limits` |
| replace-55 | `weight_limits` es `null` | 422 `model_attributes_type`, `Tiene que ser un objeto JSON` |
| replace-56 | Grupos que son un número, `null` y `{}` | 422: un `model_attributes_type` por cada uno de los dos primeros, y lo que le falta al tercero |
| replace-57 | `grade_groups` es un número y falta `age_divisions` | 422 `list_type` y `missing` |
| replace-58 | Un campo de más adentro y afuera | 200: se ignoran |
| replace-59 | La mesa | 403 `No tienes permiso para esta acción` |
| replace-60 | Sin token | 401 `No autenticado: falta el token de acceso` |
| replace-61 ★ | Un `id` de grupo 2147483648 | 422 `less_than_equal`, `Tiene que ser 2147483647 o menos` |
| replace-62 ★ | Una edad de -2147483649 | 422 `greater_than_equal`, `Tiene que ser -2147483648 o más` |
| replace-63 ★ | Un peso de 100000.5 | `Hasta 100000.5 kg` y `Más de 100000.5 kg` |
| replace-64 | Falla la 6 y también el nombre de una división | la 6 |
| replace-65 | Dos pesos a 0,1 de distancia | 200, `0.2–0.2 kg` |
