# Validación: pedidos mal formados

## Orden de las comprobaciones

1. El cuerpo no es JSON: 422, incluso sin token.
2. Token y rol: 401 o 403.
3. Números de la ruta, la consulta y campos del cuerpo: un solo 422 con todos los errores juntos, primero la ruta, después la consulta (`rules/dates_and_numbers.md`) y después los campos, en el orden del contrato.
4. El recurso no existe: 404.
5. Las reglas de cada operación, en el orden que dice su archivo.

| Caso | Situación | Resultado |
|---|---|---|
| validation-14 | Ruta y cuerpo malos, sin token | 401 |
| validation-24 | Cuerpo vacío, sin token | 401: un cuerpo vacío no es un JSON roto |
| validation-15 | Una operación sin cuerpo en el contrato recibe uno roto | no lo mira |
| validation-23 | El combate no existe y los puntos están empatados | 404 |

## Forma del 422 de formato

`detail` es una lista. Cada error lleva `type`, `loc`, `msg`, `input` y, cuando la tabla lo dice, `ctx`.

- `loc`: `["path", "match_id"]` o `["body", "red_points"]`.
- `input`: el valor recibido, tal como llegó. En un campo que falta, es el cuerpo entero.

| Caso | Situación | `type` | `msg` | `ctx` |
|---|---|---|---|---|
| validation-01 | El cuerpo no es JSON; aquí, sin token | `json_invalid` | `El cuerpo no es un JSON válido` | con una clave `error` |
| validation-02 | Cuerpo vacío; `loc` es `["body"]` e `input` es `null` | `missing` | `Falta el cuerpo de la petición` | |
| validation-03 | Cuerpo `null` | `missing` | igual | |
| validation-04 | JSON que no es un objeto; `loc` es `["body"]` | `model_attributes_type` | `Tiene que ser un objeto JSON` | |
| validation-27 | Llega sin `Content-Type: application/json`; `input` es el texto recibido | `model_attributes_type` | igual | |
| validation-05 | Falta un campo obligatorio | `missing` | `Falta este campo` | |
| validation-06 | Número con decimales: `1.5` | `int_from_float` | `Tiene que ser un número entero` | |
| validation-07 | Texto que no es un entero: `"abc"`, `""`, `"1.5"`, `"+ 4"` | `int_parsing` | `Tiene que ser un número entero` | |
| validation-26 | Texto con un punto y nada detrás: `"1."` | `int_parsing` | igual | |
| validation-08 | `null`, lista u objeto donde va un número | `int_type` | `Tiene que ser un número entero` | |
| validation-09 | Mayor que el máximo | `less_than_equal` | `Tiene que ser 2147483647 o menos` | `{"le": 2147483647}` |
| validation-10 | Menor que el mínimo | `greater_than_equal` | `Tiene que ser 1 o más` | `{"ge": 1}` |
| validation-11 | Valor fuera de una lista cerrada | `enum` | `Tiene que ser uno de: 'points', 'withdrawal' o 'disqualification'` | `{"expected": "'points', 'withdrawal' or 'disqualification'"}` |
| validation-12 | Valor de la lista que esta operación no admite | `value_error` | el texto que dé la regla | `{"error": {}}` |
| validation-13 | Fallan la ruta y dos campos | los tres errores juntos | | |

En `json_invalid`, `loc` es `["body", posición]` e `input` es `{}`. La posición es aproximada y `ctx.error` es libre: ninguna prueba los compara.

## Qué cuenta como entero

| Caso | Llega | Vale |
|---|---|---|
| validation-16 | `2.0`, `1e1`, `"3"` | 2, 10, 3 |
| validation-17 | `true`, `false`, `" 1 "` | 1, 0, 1 |
| validation-18 | `"9.0"`, `"+4"`, `"-3"` | 9, 4, -3 |
| validation-25 | `"01"`, `"1_000"` | 1, 1000 |
| validation-19 | En la ruta, `/categories/1.0/bracket` | la categoría 1 |

`"1e1"`, `"0x1"` y `"1.5"` son texto que no es un entero.

## Límites

- Todo entero va de -2147483648 a 2147483647.
- Los ids del cuerpo y `round_number` van desde 1, salvo los `id` de `rules/structure_update.md`.

| Caso | Situación | Resultado |
|---|---|---|
| validation-20 | Id 0 o negativo en la ruta | 404, no es un error de formato |
| validation-21 | Puntos negativos | valen: -3 le gana a -5 |
| validation-22 | Un campo que no está en el contrato | se ignora |
| validation-28 | Id 0 en el cuerpo | 422 `greater_than_equal`, `Tiene que ser 1 o más` |
| validation-29 | Puntos en los dos extremos: 2147483647 y -2147483648 | valen |
| validation-30 | Puntos -2147483649 | 422 `greater_than_equal`, `Tiene que ser -2147483648 o más` |

## Método que la ruta no acepta

La ruta existe en el contrato, pero no con ese método: 405 `Esta ruta no acepta GET; acepta DELETE, POST`. La cabecera `Allow` trae la misma lista: todos los que acepta, por orden alfabético. No se mira el token.

★ La API anterior responde lo mismo, pero en una ruta con dos métodos nombra uno solo. Pacha dejó decidirlo a la sesión y se nombran todos (2026-12-30).

| Caso | Situación | Resultado |
|---|---|---|
| validation-54 ★ | `GET` a `/matches/1/forfeit`, que acepta `POST` y `DELETE` | 405, acepta `DELETE, POST` |
| validation-55 | `DELETE` a `/tournaments/1/start`, que solo acepta `POST` | 405, acepta `POST` |
| validation-56 | `PUT` a `/categories/1/bracket`, que solo acepta `GET` | 405, acepta `GET` |

## Una barra de más al final

Una ruta del contrato con una o más barras de más al final responde 307, sin cuerpo. `Location` trae la misma dirección sin esas barras, con su consulta. Vale para cualquier método, también uno que la ruta no acepta, y no se mira el token ni se hace nada: el navegador repite solo el pedido en la dirección buena. Si sin las barras tampoco es una ruta, 404 `No existe esa ruta`. Antes solo se miran el tamaño del pedido y el `OPTIONS` del navegador (`rules/service.md`).

Es lo que hace la API anterior. Pacha lo aprobó el 2026-12-30.

| Caso | Situación | Resultado |
|---|---|---|
| validation-57 | `GET` a `/clubs/` | 307 a `/clubs` |
| validation-58 | `GET` a `/clubs/1/` | 307 a `/clubs/1` |
| validation-59 | `GET` a `/athletes/?q=%C3%B1&limit=5`, sin token | 307 a `/athletes?q=%C3%B1&limit=5` |
| validation-60 | Un `ADMIN` crea un club en `/clubs/` | 307 a `/clubs`, y el club no se crea |
| validation-61 | `GET` a `/clubs///` | 307 a `/clubs` |
| validation-62 | `DELETE` a `/tournaments/1/start/`, que solo acepta `POST` | 307 a `/tournaments/1/start` |
| validation-63 | `GET` a `/health/` | 307 a `/health` |
| validation-64 | `GET` a `/nada/`, que no existe | 404 |
| validation-65 | `GET` a `/clubs/1/nada/`: solo el comienzo es una ruta | 404 |
