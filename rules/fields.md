# Campos: textos, listas y sí o no

Amplía `rules/validation.md`: el orden de las comprobaciones y la forma del 422 son los de ahí.

El largo de un texto se cuenta en caracteres: un emoji es uno, aunque ocupe dos lugares en JavaScript.

Los casos con ★ son distintos de la API anterior a propósito: `rules/team.md` dice cuáles y por qué.

| Caso | Situación | `type` | `msg` | `ctx` |
|---|---|---|---|---|
| validation-31 | Un número donde va un texto | `string_type` | `Tiene que ser un texto` | |
| validation-32 | `null` donde va un texto obligatorio | `string_type` | igual | |
| validation-33 | Texto vacío donde el mínimo es 1 | `string_too_short` | `No puede quedar vacío` | `{"min_length": 1}` |
| validation-52 ★ | Solo espacios, en un texto que se recorta; `input` es lo que llegó | `string_too_short` | igual | igual |
| validation-53 ★ | Un texto con medio emoji, `"\ud800"`, donde va un texto | `string_type` | `Tiene que ser un texto` | |
| validation-34 | Texto corto, con otro mínimo | `string_too_short` | `Tiene que tener al menos 8 caracteres` | `{"min_length": 8}` |
| validation-35 | 7 emojis donde el mínimo es 8 | `string_too_short` | igual | igual |
| validation-36 | Texto largo, por uno | `string_too_long` | `Puede tener hasta 60 caracteres` | `{"max_length": 60}` |
| validation-37 | Una contraseña de 129 caracteres | `string_too_long` | `Puede tener hasta 128 caracteres` | `{"max_length": 128}` |
| validation-38 | Un texto donde va una lista | `list_type` | `Tiene que ser una lista` | |
| validation-39 | Lista vacía donde el mínimo es 1 | `too_short` | `Tiene que tener al menos un elemento` | `{"field_type": "List", "min_length": 1, "actual_length": 0}` |
| validation-40 | Lista larga; sus elementos ya no se miran | `too_long` | `Puede tener hasta 5 elementos` | `{"field_type": "List", "max_length": 5, "actual_length": 6}` |
| validation-41 | Elementos fuera de una lista cerrada: un error por cada uno, con su posición en `loc`, como `["body", "roles", 0]` | `enum` | `Tiene que ser uno de: 'admin', 'control_table', 'inspector', 'weigh_in' o 'awards'` | `{"expected": "'admin', 'control_table', 'inspector', 'weigh_in' or 'awards'"}` |
| validation-42 | Un elemento repetido | `value_error` | el texto que dé la regla | `{"error": {}}` |
| validation-43 | Uno repetido y otro fuera de la lista | `enum` | solo el error del segundo | |
| validation-44 | Un texto o un entero que no es sí ni no: `"si"`, `""`, `" true "`, `2` | `bool_parsing` | `Tiene que ser true o false` | |
| validation-45 | El entero `2` | `bool_parsing` | igual | |
| validation-46 | Un número con decimales, una lista o un objeto donde va sí o no | `bool_type` | igual | |
| validation-47 | Un campo de más, donde la operación no los admite; van después de los del contrato, en el orden en que llegaron | `extra_forbidden` | `Este campo no existe` | |
| validation-48 | Fallan los tres campos | los tres errores juntos, en el orden del contrato | | |

Cuenta como sí `true`, `1`, `"1"`, `"true"`, `"t"`, `"yes"`, `"y"` y `"on"`; como no, `false`, `0`, `"0"`, `"false"`, `"f"`, `"no"`, `"n"` y `"off"`. En los textos no importan las mayúsculas.

| Caso | Llega | Vale |
|---|---|---|
| validation-49 | `0` | `false` |
| validation-50 | `"OFF"` | `false` |
| validation-51 | `"Yes"`, en un usuario desactivado | `true` |
