# Ver, llamar e inspeccionar un combate

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`; cómo se muestra un combate, en `rules/match_view.md`.

Un combate pendiente tiene una **fase**: `PENDING`, `CALLED` (los atletas van a la mesa de inspección) o `READY` (los dos lados ya pasaron). La mesa de inspección es una para todas las áreas, así que puede haber muchos llamados a la vez. Cargar un round no cambia la fase guardada.

Las tres operaciones que cambian la fase responden 200 con el combate y miran, en este orden:

1. El combate no existe: 404 `Combate no encontrado`.
2. El torneo no está en curso: 409, con el texto de cada operación.
3. El combate no está `PENDING`: 409 `El combate ya terminó: no se puede …`.
4. Ya tiene rounds: 409 `El combate ya tiene rounds cargados: no se puede …`.
5. Lo propio de cada operación.

Un combate de exhibición, o uno sin área, se llama igual que los demás.

## Ver un combate: `get_match`

| Caso | Situación | Resultado |
|---|---|---|
| seematch-01 | Terminó por retiro, con dos rounds, sin token | 200 con todos sus datos: la fase es nula y las marcas de inspección siguen |
| seematch-02 | Llamado, solo el rojo inspeccionado | 200, `phase` `called` |
| seematch-03 | Listo, con un round | `in_combat` `true` y la fase sigue en `ready` |
| seematch-04 | Espera a sus dos rivales, sin área | nombres, área y número nulos |
| seematch-05 | El rojo no se presentó al pesaje de esta categoría; el azul está descalificado en otra | solo el rojo sale descalificado |
| seematch-06 | De exhibición, con el rojo descalificado en su categoría | nadie sale descalificado |
| seematch-07 | No existe | 404 `Combate no encontrado` |
| seematch-08 | Con un token inválido | 200: el token se ignora |
| seematch-09 | Un `id` que no es un número | 422 `int_parsing` |
| seematch-10 | Atletas con CI, fecha de nacimiento, peso y estatura, sin token | no sale ninguno de los cuatro |
| seematch-11 | Ganado sin pelear | fase, hora de fin y motivo nulos |

## Llamar a inspección: `call_match_to_inspection`

La fase pasa de `PENDING` a `CALLED`. Fuera de curso: `Solo se puede llamar un combate con el torneo en curso`. Lo propio, en este orden:

1. Falta un atleta: 409 `El combate todavía no tiene ambos atletas definidos: no se puede llamar`.
2. La fase no es `PENDING`: 409 `El combate ya fue llamado`.

El pedido no lleva cuerpo; si llega uno, se ignora.

| Caso | Situación | Resultado |
|---|---|---|
| call-01 | Pendiente, con otro ya llamado en la misma área | 200 con todos sus datos, y los demás no cambian |
| call-02 | Ya llamado | 409 `El combate ya fue llamado`, y no cambia nada |
| call-03 | Ya listo | 409, el mismo texto, y sigue listo |
| call-04 | Terminado | 409 `El combate ya terminó: no se puede llamar` |
| call-05 | Ganado sin pelear | 409, igual |
| call-06 | Pase directo | 409, igual: se mira antes que falte un atleta |
| call-07 | Con un round | 409 `El combate ya tiene rounds cargados: no se puede llamar` |
| call-08 | Llamado y con un round | 409, el de los rounds |
| call-09 | Falta el rojo | 409, el texto 1 |
| call-10 | Falta el azul | 409, el texto 1 |
| call-11 | Torneo en pesaje | 409, fuera de curso |
| call-12 | Torneo finalizado, y el combate terminó | 409, fuera de curso |
| call-13 | No existe | 404 `Combate no encontrado` |
| call-14 | El administrador | 200 |
| call-15 | Un usuario del equipo con rol `ADMIN` | 200 |
| call-16 | El inspector | 403 `No tienes permiso para esta acción`, y no cambia nada |
| call-17 | Sin token | 401 `No autenticado: falta el token de acceso`, y no cambia nada |
| call-18 | De exhibición | 200 |
| call-19 | Pendiente, pero sin área | 200 |
| call-20 | Llega un JSON roto como cuerpo | 200: se ignora |
| call-21 | Un `id` que no es un número | 422 `int_parsing` |
| call-22 | Sin combate: no quedó nadie para pelear | 409 `El combate ya terminó: no se puede llamar` |
| call-23 | Terminado, con sus rounds | 409, igual: se mira antes que los rounds |

## Deshacer el llamado: `undo_match_call`

La fase vuelve a `PENDING` y las dos marcas se borran. Fuera de curso: `Solo se puede deshacer un llamado con el torneo en curso`. Lo propio: si la fase es `PENDING`, 409 `El combate no fue llamado`.

| Caso | Situación | Resultado |
|---|---|---|
| uncall-01 | Llamado, con el rojo inspeccionado | 200 con sus datos; pendiente y sin marcas, y los demás no cambian |
| uncall-02 | Listo | 200, igual |
| uncall-03 | No fue llamado | 409 `El combate no fue llamado` |
| uncall-04 | Listo y con un round | 409 `El combate ya tiene rounds cargados: no se puede deshacer el llamado` |
| uncall-05 | Terminado, con sus rounds y la fase guardada en listo | 409 `El combate ya terminó: no se puede deshacer el llamado` |
| uncall-06 | Torneo finalizado | 409, fuera de curso |
| uncall-07 | Torneo en pesaje, sin llamar | 409, fuera de curso |
| uncall-08 | No existe | 404 `Combate no encontrado` |
| uncall-09 | Un usuario del equipo con rol `ADMIN` | 200 |
| uncall-10 | El inspector | 403, y no cambia nada |
| uncall-11 | Sin token | 401, y no cambia nada |
| uncall-12 | Se deshace y se llama de nuevo | 200, y empieza sin marcas |
| uncall-13 | Un `id` que no es un número | 422 `int_parsing` |
| uncall-14 | El administrador | 200 |
| uncall-15 | Con un round, y no fue llamado | 409, el de los rounds |

## Marcar la inspección: `set_match_inspection`

El cuerpo trae `red_inspected` y `blue_inspected`, verdadero o falso. El que no llega, o llega nulo, no cambia. Con los dos marcados la fase queda en `READY`; si falta uno, en `CALLED`. Un campo de más se ignora.

Fuera de curso: `Solo se puede marcar la inspección con el torneo en curso`. Lo propio: si la fase es `PENDING`, 409 `El combate no fue llamado: no se puede marcar la inspección`.

| Caso | Situación | Resultado |
|---|---|---|
| inspect-01 | El rojo | 200 con sus datos; sigue llamado, y los demás combates no cambian |
| inspect-02 | El azul | 200, sigue llamado |
| inspect-03 | Los dos juntos | 200, listo |
| inspect-04 | El azul, con el rojo ya marcado | listo |
| inspect-05 | El rojo, con el azul ya marcado | listo |
| inspect-06 | Listo, y se desmarca el rojo | vuelve a llamado; el azul sigue marcado |
| inspect-07 | Listo, y se desmarca el azul | vuelve a llamado; el rojo sigue marcado |
| inspect-08 | Listo, y se desmarcan los dos | llamado, sin marcas |
| inspect-09 | `{}` | 200 y no cambia nada |
| inspect-10 | Los dos en `null`, estando listo | 200 y no cambia nada |
| inspect-11 | Se desmarca el rojo y se marca el azul | llamado, con el azul |
| inspect-12 | `"yes"` y `1` | valen como verdadero |
| inspect-13 | Llegan también `phase` y `winner_id` | se ignoran |
| inspect-14 | No fue llamado | 409, el texto propio |
| inspect-15 | Listo y con un round | 409 `El combate ya tiene rounds cargados: no se puede marcar la inspección` |
| inspect-16 | Terminado, con sus rounds | 409 `El combate ya terminó: no se puede marcar la inspección` |
| inspect-17 | Torneo finalizado | 409, fuera de curso |
| inspect-18 | No existe | 404 `Combate no encontrado` |
| inspect-19 | El administrador | 200 |
| inspect-20 | Un usuario del equipo con rol `ADMIN` | 200 |
| inspect-21 | La mesa de control | 403, y no cambia nada |
| inspect-22 | Sin token | 401, y no cambia nada |
| inspect-23 | `"si"` y `1.5` | 422 `bool_parsing` y `bool_type`, y no cambia nada |
| inspect-24 | Un JSON roto, sin token | 422 `json_invalid` |
| inspect-25 | Sin cuerpo | 422 `missing`, `Falta el cuerpo de la petición` |
| inspect-26 | Torneo en pesaje, sin llamar | 409, fuera de curso |
| inspect-27 | De exhibición | 200 |
| inspect-28 | Con un round, y no fue llamado | 409, el de los rounds |
