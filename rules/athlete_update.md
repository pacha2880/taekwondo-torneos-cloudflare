# Editar un atleta: `update_athlete`

Quién puede está en `rules/access.md`; qué acepta cada campo, qué es un parecido y qué datos salen, en `rules/athletes.md`; cuándo un atleta encaja en una categoría, en «Quién encaja» de `rules/categories.md`; los estados del torneo, en `rules/start.md`. El caso con ★ es distinto de la API anterior a propósito: `rules/athletes.md` dice por qué.

Cambian solo los campos que llegan. `null` borra `height_cm`; en los demás, salvo `ci`, es como si no llegara. El CI se borra solo si llega `has_no_ci`: cómo se combinan los dos lo dice la tabla de `rules/athletes.md`. Un campo de más se ignora, también `account_id`. La consulta trae `confirm_withdrawal`, sí o no; si falta, es no.

Responde 200 con los datos del atleta ya cambiado y las tres listas: `similar_athlete_ids`, sin contarse a sí mismo, `moved_registrations` y `withdrawn_category_ids`.

Con un club nuevo, el de sus inscripciones lo dice «El club con el que compite» de `rules/registrations.md`.

## Orden de las comprobaciones

Después del formato. Si una falla, no cambia nada:

1. El atleta no existe: 404 `Atleta no encontrado`.
2. El club que llega no existe: 404 `Club no encontrado`.
3. El CI que llega es de otro atleta: 409 `Ya existe un atleta con ese CI`.
4. Sus inscripciones, como sigue.

## Sus inscripciones

Solo se miran si cambia de verdad `gender`, `weight_kg`, `grade` o `birth_date`: mandar el valor que ya tenía no cuenta. Entonces, con los valores nuevos, se busca en qué categorías inscritas ya no encaja. Qué pasa con cada una depende del estado de ahora de su torneo:

| Estado | Qué pasa |
|---|---|
| `IN_PROGRESS` | 409 `No se puede hacer este cambio: el atleta dejaría de encajar en su categoría del torneo «Copa 1»`, aunque llegue confirmado |
| `REGISTRATION_OPEN`, `WEIGH_IN` | hace falta confirmar |
| `DRAFT`, `FINISHED` | nada: la inscripción queda como está |

Si alguna necesita confirmar y `confirm_withdrawal` es no: 409 `Este cambio retira al atleta de: Única · Cadete · Masculino · Hasta 40 kg (Copa 1). Hay que confirmar para continuar: pasa a la categoría de la misma modalidad del torneo donde encaje o, si no encaja en ninguna, se lo retira`. Van todas, separadas por `, `, cada una con el nombre completo de la categoría y entre paréntesis el del torneo.

Con `confirm_withdrawal`, cada una de esas inscripciones:

- **Pasa a otra categoría** del mismo torneo y la misma `discipline` donde encaje con los valores nuevos. No puede haber más de una (`rules/structure.md`). Conserva su `id`, pierde los dos pesos y queda `PENDING`, o `NOT_REQUIRED` si la nueva es de Festival o de poomsae. Sale en `moved_registrations` con `registration_id` y `category_id`, la nueva.
- **Se borra**, si no encaja en ninguna. Sale en `withdrawn_category_ids` la categoría que tenía.

En el mensaje y en las dos listas van por el `id` de la categoría que tenían, de menor a mayor. Si hay varios torneos `IN_PROGRESS`, el 409 nombra el de la primera en ese orden.

## Casos

| Caso | Situación | Resultado |
|---|---|---|
| editathlete-01 | `{}` | 200 con todos sus datos y no cambia nada |
| editathlete-02 | Todos los campos en `null` | 422 `Escribe el CI o marca que no tiene`, y no cambia nada |
| editathlete-03 | Un CI vacío, sin declarar que no tiene | el mismo 422, con `""` en `input` |
| editathlete-29 | Un nombre, CI `null`, y `has_no_ci` es no | el mismo 422, y no cambia nada |
| editathlete-30 | Todos en `null`, y declara que no tiene CI | se borran `ci` y `height_cm`; lo demás queda |
| editathlete-31 | Un CI de solo espacios, y declara que no tiene | se borra |
| editathlete-32 | Solo declara que no tiene CI | se borra |
| editathlete-33 | Un CI, y declara que no tiene | 422 `Si no tiene CI, deja el CI vacío`, y no cambia nada |
| editathlete-34 | Un CI, y `has_no_ci` es no | se guarda |
| editathlete-35 | Solo `has_no_ci`, y es no | 200 y el CI queda |
| editathlete-36 | Estaba guardado sin CI, y llega otro nombre con `has_no_ci` en no | 200: el CI no se mira |
| editathlete-37 | `has_no_ci` es `"quizás"` | solo el 422 `bool_parsing` de `has_no_ci` |
| editathlete-38 | CI de 4 dígitos, y declara que no tiene | solo el 422 del formato del CI |
| editathlete-39 | Nombre vacío, CI `null` sin declararlo y peso 0 | los tres errores, en orden |
| editathlete-40 | El CI es un número, y `has_no_ci` una lista | 422 `string_type` y `bool_type`, en ese orden |
| editathlete-04 | Los ocho datos | 200 y cambian los ocho |
| editathlete-05 | Solo el nombre, con espacios alrededor | se guarda sin ellos; el CI y la estatura quedan |
| editathlete-06 | El CI que ya tenía | 200 |
| editathlete-07 | El CI de otro, en minúsculas | 409, y no cambia nada |
| editathlete-08 | El club no existe | 404 `Club no encontrado` |
| editathlete-09 | El club no existe y el CI es de otro | 404 |
| editathlete-10 | El atleta no existe, y el club tampoco | 404 `Atleta no encontrado` |
| editathlete-11 | El atleta no existe y el nombre está vacío | 422 |
| editathlete-12 | Llegan `account_id` e `id` | 200: se ignoran |
| editathlete-13 | Fallan la ruta, la consulta y dos campos | los cuatro errores, en ese orden |
| editathlete-14 | La mesa | 403 `No tienes permiso para esta acción`, sin ningún dato |
| editathlete-22 | El pesaje | 403, sin ningún dato |
| editathlete-23 | Un nombre, y peso 0 | 422 `greater_than`, y no cambia nada |
| editathlete-24 | Peso 0,1 | 200 |
| editathlete-25 | Peso 300 | 200 |
| editathlete-26 | Un nombre, y peso 300,1 | 422 `less_than_equal`, y no cambia nada |
| editathlete-27 | Peso 300,15 | 422, solo `less_than_equal` |
| editathlete-28 | Estaba guardado con 400 kg, y llega solo el nombre | 200: el peso guardado no se mira |
| editathlete-15 | Sin token | 401 `No autenticado: falta el token de acceso`, sin ningún dato |
| editathlete-16 | Un usuario del equipo con rol `ADMIN` | 200 |
| editathlete-17 | El nombre nuevo es el de otro que nació el mismo día | sale en `similar_athlete_ids`, y él mismo no |
| editathlete-18 | Los dos tenían CI y se borra el suyo | el otro sale en `similar_athlete_ids` |
| editathlete-19 | Nombre y club nuevos, con el torneo en curso | 200, y el ranking muestra el club nuevo |
| editathlete-20 | Un JSON roto, sin token | 422 `json_invalid` |
| editathlete-21 ★ | Un nombre y un CI con medio emoji | 422 `string_type` por cada uno |

Con inscripciones. Los pesos van de «Hasta 40 kg» a «Más de 40 kg»:

| Caso | Situación | Resultado |
|---|---|---|
| refit-01 | Inscripciones abiertas, pasa de 40 a 40,1 kg, sin confirmar | 409 con la categoría y el torneo, y no cambia nada |
| refit-02 | Lo mismo, confirmado | pasa a «Más de 40 kg», `PENDING` |
| refit-03 | En pesaje, ya pesado dos veces, confirmado | pasa, pierde los dos pesos y queda `PENDING` |
| refit-04 | Inscripciones abiertas y la fecha límite vencida, confirmado | pasa: es pesaje |
| refit-05 | En curso, sin confirmar | 409 con el nombre del torneo, y no cambia nada |
| refit-06 | En curso, confirmado | el mismo 409 |
| refit-07 | Finalizado | 200; la inscripción queda como está |
| refit-08 | En preparación | 200; la inscripción queda como está |
| refit-09 | Baja de 40 a 38 kg y sigue encajando | 200; conserva su pesaje |
| refit-10 | Ya no encajaba, y cambian solo nombre y estatura | 200 sin confirmar |
| refit-11 | Ya no encajaba, y llega el mismo peso | 200 sin confirmar |
| refit-12 | Ya no encajaba por la edad, y cambia el peso a otro que entra | 409: hay que confirmar |
| refit-13 | Cambia de género, inscrito en combate y poomsae, confirmado | pasan las dos, cada una a su modalidad; la de poomsae queda `NOT_REQUIRED` |
| refit-14 | Lo mismo, sin confirmar | 409 con las dos, por `id` de categoría aunque se inscribió en otro orden |
| refit-15 | Pasa a tener 9 años, inscrito en combate y poomsae, confirmado | combate pasa a Festival, `NOT_REQUIRED`; de poomsae se borra |
| refit-16 | De Festival pasa a tener 10 años, confirmado | pasa a combate, `PENDING` |
| refit-17 | Ninguna categoría le queda, confirmado | se borra y sale en `withdrawn_category_ids` |
| refit-18 | Cambia de grado y pasa al otro grupo, confirmado | pasa al otro grupo |
| refit-19 | Dos torneos abiertos, confirmado | pasa en los dos, cada uno a una categoría suya |
| refit-20 | Un torneo abierto y otro en curso, confirmado | 409 por el que está en curso, y no cambia nada |
| refit-32 | Lo mismo, sin confirmar | el mismo 409: no se pide confirmar |
| refit-21 | Un torneo abierto y otro finalizado, confirmado | pasa solo en el abierto |
| refit-22 | Dos torneos en curso | 409 con el de la categoría de `id` menor |
| refit-23 | No encaja y el CI es de otro, confirmado | 409 por el CI, y no cambia nada |
| refit-24 | Descalificado por peso, confirmado | pasa y queda `PENDING` |
| refit-25 | `confirm_withdrawal=true` y sigue encajando | 200; conserva su pesaje |
| refit-26 | Otro atleta inscrito en la misma categoría | su inscripción no cambia |
| refit-27 | En curso, cambia el peso y sigue encajando | 200 |
| refit-28 | La inscripción la hizo su cuenta, confirmado | conserva quién la hizo |
| refit-29 | `confirm_withdrawal=no` | como si faltara |
| refit-30 | Cambia solo la fecha de nacimiento dentro del mismo año | 200 sin confirmar |
| refit-31 | Después de retirarlo de la única que tenía, se piden las categorías con inscritos | lista vacía |
