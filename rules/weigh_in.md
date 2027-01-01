# Pesaje

Quién puede llamar cada operación está en `rules/access.md`: el pesaje o un `ADMIN`. Los datos que salen son los de `rules/registrations.md`; los estados del torneo, los de `rules/start.md`; qué es un peso, lo dice `rules/dates_and_numbers.md`.

El peso de la balanza vive en la inscripción. El `weight_kg` del atleta es el que declaró: aquí no se mira ni cambia.

## Los pasos

| Estado | Qué puede pasar |
|---|---|
| `PENDING` | se carga el primer peso: si entra, `CLEARED`; si no, `FAILED_FIRST` |
| `FAILED_FIRST` | el pesaje decide: `SECOND_ALLOWED` o `DISQUALIFIED` |
| `SECOND_ALLOWED` | se carga el segundo peso: si entra, `CLEARED`; si no, `DISQUALIFIED` |

Entra si está entre `min_weight` y `max_weight` de su categoría, los dos incluidos y sin tolerancia; un `null` no limita. Edad, género y grado no se miran.

## Orden de las comprobaciones

Vale para las cuatro operaciones. Después del formato:

1. La inscripción no existe: 404 `Inscripción no encontrada`.
2. El torneo no está en `WEIGH_IN` ahora: 409 `El pesaje solo se carga con el torneo en pesaje`.
3. La inscripción es `NOT_REQUIRED`: 409 `Esta inscripción no necesita pesaje`.
4. Su estado no es uno de los que admite la operación: 409 `No se puede hacer esto: el atleta …`, terminado así:

| Estado | Termina |
|---|---|
| `PENDING` | `todavía no se pesó` |
| `FAILED_FIRST` | `no entró en el primer pesaje y espera la decisión` |
| `SECOND_ALLOWED` | `tiene habilitado el segundo pesaje` |
| `CLEARED` | `ya está habilitado` |
| `DISQUALIFIED` | `ya está descalificado` |
| `NO_SHOW` | `no se presentó` |

Las cuatro responden 200 con los datos de la inscripción.

## Cargar un peso: `record_weigh_in`

Llega `weight_kg`. Un campo de más se ignora. Es el peso de una persona (`rules/dates_and_numbers.md`): mayor que 0 y hasta 300 kg.

Admite `PENDING`, que guarda `first_weight_kg`, y `SECOND_ALLOWED`, que guarda `second_weight_kg` y conserva el primero. No entrar no es un error: responde 200 y lo dice el estado.

En los casos, la categoría va de 36,1 a 40 kg.

| Caso | Situación | Resultado |
|---|---|---|
| weigh-01 | Entra | 200 con todos los datos, `cleared`, y queda guardado |
| weigh-02 | Pesa el máximo exacto | `cleared` |
| weigh-03 | Pesa el mínimo exacto | `cleared` |
| weigh-04 | 0,1 kg más que el máximo | `failed_first`, con su peso |
| weigh-05 | 0,1 kg menos que el mínimo | `failed_first`, con su peso |
| weigh-06 | La categoría no tiene máximo | `cleared` con 200 kg |
| weigh-07 | La categoría no tiene mínimo | `cleared` con 0,1 kg |
| weigh-08 | El segundo peso entra | `cleared`, y conserva el primero |
| weigh-09 | El segundo peso no entra | `disqualified`, y conserva el primero |
| weigh-10 | Espera la decisión | 409, y no cambia nada |
| weigh-11 | Ya habilitado | 409, y no cambia nada |
| weigh-12 | Descalificado | 409, y no cambia nada |
| weigh-13 | No se presentó | 409 |
| weigh-14 | De Festival | 409 `Esta inscripción no necesita pesaje` |
| weigh-15 | De poomsae | 409, el mismo texto |
| weigh-16 | Inscripciones abiertas, un milisegundo antes de la fecha límite | 409 `El pesaje solo se carga con el torneo en pesaje` |
| weigh-17 | En el instante exacto de la fecha límite | 200 |
| weigh-18 | En preparación | 409, el mismo texto |
| weigh-19 | En curso | 409, el mismo texto |
| weigh-20 | Finalizado | 409, el mismo texto |
| weigh-21 | En curso, y ya está habilitado | el 409 del torneo |
| weigh-22 | En curso, de Festival | el 409 del torneo |
| weigh-23 | No existe | 404 `Inscripción no encontrada` |
| weigh-24 | Peso 0 | 422 `greater_than` |
| weigh-25 | Peso -1 | 422 `greater_than` |
| weigh-26 | Peso -0.05 | 422 `greater_than`: no se miran los decimales |
| weigh-27 | Peso 40.05 | 422 `value_error` |
| weigh-28 | Peso `" 39.5 "`, un texto | vale 39,5 |
| weigh-29 | `{}` | 422 `missing` |
| weigh-30 | Peso `null` | 422 `float_type` |
| weigh-31 | El atleta declaró 60 kg y no encaja por edad, género ni grado | `cleared`; su peso declarado no cambia |
| weigh-32 | La ruta y el campo mal | 422 con los dos, primero la ruta |
| weigh-33 | La mesa | 403 `No tienes permiso para esta acción`, sin ningún dato |
| weigh-34 | Premiación | 403, sin ningún dato |
| weigh-35 | Sin token | 401 `No autenticado: falta el token de acceso`, sin ningún dato |
| weigh-36 | Un `ADMIN` | 200 |
| weigh-37 | Un JSON roto, sin token | 422 `json_invalid` |
| weigh-38 | Llega también `weigh_in_status` | se ignora |
| weigh-39 | Hay otro inscrito en la categoría | su inscripción no cambia |
| weigh-40 | El segundo peso es el mínimo exacto | `cleared` |
| weigh-41 | El segundo peso es 0,1 kg menos que el mínimo | `disqualified` |
| weigh-42 | Peso `"nan"` | 422 `less_than_equal` |
| weigh-43 | Peso `"inf"` | 422 `less_than_equal` |
| weigh-44 | Peso 0,1 | vale: `failed_first` |
| weigh-45 | Peso 300 | vale: `failed_first` |
| weigh-46 | Peso 300,1 | 422 `less_than_equal`, `Tiene que ser 300 o menos` |
| weigh-47 | Peso 300,15 | 422, solo `less_than_equal` |

## Borrar el pesaje: `clear_weigh_in`

Para corregir un error de carga. Admite cualquier estado que se pesa: queda `PENDING`, sin ninguno de los dos pesos.

| Caso | Situación | Resultado |
|---|---|---|
| clearweigh-01 | Habilitado, con dos pesos | `pending`, los dos `null` |
| clearweigh-02 | Espera la decisión | `pending` |
| clearweigh-03 | Con el segundo pesaje habilitado | `pending` |
| clearweigh-04 | Descalificado | `pending`, los dos `null` |
| clearweigh-05 | Todavía no se pesó | 200, y no cambia nada |
| clearweigh-06 | De Festival | 409 `Esta inscripción no necesita pesaje` |
| clearweigh-07 | De poomsae | 409, el mismo texto |
| clearweigh-08 | Inscripciones abiertas | 409 `El pesaje solo se carga con el torneo en pesaje` |
| clearweigh-09 | En el instante exacto de la fecha límite | 200 |
| clearweigh-10 | En curso | 409, y conserva los pesos |
| clearweigh-11 | En preparación | 409 |
| clearweigh-12 | Finalizado | 409 |
| clearweigh-13 | No existe | 404 `Inscripción no encontrada` |
| clearweigh-14 | La mesa | 403, y no cambia nada |
| clearweigh-15 | Premiación | 403, y no cambia nada |
| clearweigh-16 | Sin token | 401, y no cambia nada |
| clearweigh-17 | Un `ADMIN` | 200 |
| clearweigh-18 | La ruta no es un número | 422 `int_parsing` |
| clearweigh-19 | No se presentó | `pending` |
| clearweigh-20 | Hay otro inscrito, ya pesado, en la categoría | su inscripción no cambia |
| clearweigh-21 | Se borra y se pesa de nuevo | el peso nuevo es el primero |

## Decidir: `allow_second_weigh_in` y `disqualify_for_weight`

Las dos admiten solo `FAILED_FIRST`. La primera lo deja `SECOND_ALLOWED` y la segunda, `DISQUALIFIED`. El primer peso se conserva. No llevan cuerpo: si llega uno, no se mira.

| Habilitar el segundo | Descalificar | Situación | Resultado |
|---|---|---|---|
| secondweigh-01 | disqualify-01 | Espera la decisión | 200 con todos los datos, y queda guardado |
| secondweigh-02 | disqualify-02 | Todavía no se pesó | 409, y no cambia nada |
| secondweigh-03 | disqualify-03 | Con el segundo pesaje habilitado | 409, y no cambia nada |
| secondweigh-04 | disqualify-04 | Ya habilitado | 409, y no cambia nada |
| secondweigh-05 | disqualify-05 | Ya descalificado | 409, y no cambia nada |
| secondweigh-06 | disqualify-06 | No se presentó | 409, y no cambia nada |
| secondweigh-07 | disqualify-07 | De Festival | 409 `Esta inscripción no necesita pesaje` |
| secondweigh-08 | disqualify-08 | De poomsae | 409, el mismo texto |
| secondweigh-09 | disqualify-09 | Inscripciones abiertas | 409 `El pesaje solo se carga con el torneo en pesaje` |
| secondweigh-10 | disqualify-10 | En el instante exacto de la fecha límite | 200 |
| secondweigh-11 | disqualify-11 | En curso | 409, y no cambia nada |
| secondweigh-12 | disqualify-12 | En preparación | 409 |
| secondweigh-13 | disqualify-13 | Finalizado | 409 |
| secondweigh-14 | disqualify-14 | No existe | 404 `Inscripción no encontrada` |
| secondweigh-15 | disqualify-15 | La mesa | 403, y no cambia nada |
| secondweigh-16 | disqualify-16 | Premiación | 403, y no cambia nada |
| secondweigh-17 | disqualify-17 | Sin token | 401, y no cambia nada |
| secondweigh-18 | disqualify-18 | Un `ADMIN` | 200 |
| secondweigh-19 | disqualify-19 | La ruta no es un número | 422 `int_parsing` |
| secondweigh-20 | disqualify-20 | Llega un cuerpo roto | 200: no se mira |
| secondweigh-21 | disqualify-21 | Hay otro que espera la decisión | su inscripción no cambia |
