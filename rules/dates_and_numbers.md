# Fechas, horas, números con decimales y la consulta

Amplía `rules/validation.md`: el orden de las comprobaciones y la forma del 422 son los de ahí.

## Distinto de la API anterior

Los casos con ★ no coinciden con la API anterior a propósito, y las partidas grabadas no los muestran.

- Una hora que en UTC cae fuera de los años 1 a 9999 daba un error 500. Ahora es un 422.
- Un número negativo con centésimas de segundo o menos, como `-1.25`, guardaba otra hora: `23:59:58.250000` en lugar de `23:59:58.750000`. Ahora guarda la correcta, como ya hacía con el texto `"-1.25"`.
- Un `id` o una edad de la estructura fuera de los límites de todo entero es un 422 de formato, como en el resto de la API (`replace-61` y `replace-62` de `rules/structure_update.md`).
- El nombre de una división de peso muestra el límite entero, también desde 100000 (`replace-63`).

## Texto libre

En los errores `date_parsing`, `date_from_datetime_parsing`, `datetime_parsing` y `datetime_from_date_parsing`, `ctx` lleva una clave `error` con un texto que explica qué falló. Es libre: ninguna prueba lo compara.

## Fecha

Todos los errores dicen `Tiene que ser una fecha AAAA-MM-DD`. Una fecha se puede escribir de tres formas:

1. `AAAA-MM-DD`, con sus ceros y un día que exista, del año 1 al 9999.
2. Lo mismo seguido de una hora como las de abajo, con zona o sin ella, si es la medianoche exacta. El día es el que está escrito: no se pasa a UTC.
3. Un número, o un texto que es un número: el instante que cuenta la sección «Número como instante», si es una medianoche UTC exacta.

| `type` | Cuándo |
|---|---|
| `date_type` | llega `null`, `true`, `false`, una lista o un objeto; sin `ctx` |
| `date_from_datetime_inexact` | se entiende como instante, pero no es medianoche; sin `ctx` |
| `date_parsing` | el año es 0 |
| `date_from_datetime_parsing` | no se entiende, el día no existe o el número cae fuera de los años 0 a 9999 |

Si vale más de una fila, gana la primera de este orden: `date_type`, `date_from_datetime_parsing`, `date_from_datetime_inexact`, `date_parsing`.

| Caso | Llega | Resultado |
|---|---|---|
| date-01 | `"2024-02-29"` | vale |
| date-02 | `"2026-02-30"` | `date_from_datetime_parsing` |
| date-03 | `"2026-11-15T00:00:00-04:00"` | vale `2026-11-15` |
| date-04 | `"2026-11-15T10:00:00"` | `date_from_datetime_inexact` |
| date-05 | `"2026-1-5"` | `date_from_datetime_parsing` |
| date-06 | `""` | `date_from_datetime_parsing` |
| date-07 | `" 2026-11-15"`, con un espacio delante | `date_from_datetime_parsing` |
| date-08 | `"0000-01-01"` | `date_parsing` |
| date-09 | `"0001-01-01"` | vale |
| date-10 | `null` donde es obligatoria | `date_type` |
| date-11 | `true` | `date_type` |
| date-12 | `1763164800` | vale `2025-11-15` |
| date-13 | `"1763164800000"` | vale `2025-11-15` |
| date-14 | `86401` | `date_from_datetime_inexact` |
| date-15 | `"20261115"`: es un número, no una fecha sin guiones | `date_from_datetime_inexact` |
| date-16 | `253402300800000`, el año 10000 | `date_from_datetime_parsing` |
| date-17 | `"9999-12-31"` | vale |
| date-18 | `"2023-02-29"` | `date_from_datetime_parsing` |
| date-19 | `"0000-02-30"` | `date_from_datetime_parsing` |
| date-20 | `"0000-01-01T10:00"` | `date_from_datetime_inexact` |
| date-21 | `-62167219200000`, el primer día del año 0 | `date_parsing` |
| date-22 | `-62135596800001`, el último instante del año 0 | `date_from_datetime_inexact` |

## Hora con zona

Se guarda en UTC. Se escribe `AAAA-MM-DD`, un separador, la hora y la zona:

- **Separador:** `T`, `t`, un espacio o `_`.
- **Hora:** `HH:MM` o `HH:MM:SS`, de `00:00` a `23:59:59`, siempre con dos dígitos. Los segundos pueden llevar decimales, con punto o coma y al menos un dígito; desde el séptimo se cortan, sin redondear.
- **Zona:** `Z`, `z` o un signo con `HH:MM` o `HHMM`, menor que 24 horas. El menos puede ser `-` o `−`.

También vale un número, o un texto que es un número.

| `type` | `msg` | Cuándo |
|---|---|---|
| `datetime_type` | `Tiene que ser una fecha y hora ISO 8601` | llega `true`, `false`, una lista o un objeto; sin `ctx` |
| `timezone_aware` | `Tiene que llevar zona horaria (por ejemplo Z o -04:00)` | la fecha, con hora o sin ella, está bien, pero no trae zona; sin `ctx` |
| `datetime_parsing` | el primero | el año es 0; un número, no un texto, cae fuera de los años 0 a 9999; o, ★, la hora cae fuera de los años 1 a 9999 al pasarla a UTC |
| `datetime_from_date_parsing` | el primero | un texto que no se entiende, un día o una hora que no existen, o un texto con un número fuera de los años 0 a 9999 |

Si vale más de una fila, gana la primera de este orden: `datetime_type`, `datetime_from_date_parsing`, `timezone_aware`, `datetime_parsing`.

| Caso | Llega | Resultado |
|---|---|---|
| moment-01 | `"2026-11-15T09:00:00-04:00"` | vale `2026-11-15T13:00:00Z` |
| moment-02 | `"2026-11-15 13:00z"` | vale, sin segundos |
| moment-03 | `"2026-11-15T13:00:00.1234569Z"` | vale con `.123456` |
| moment-04 | `"2026-11-15T13:00:00"` | `timezone_aware` |
| moment-05 | `"2026-11-15"` | `timezone_aware` |
| moment-06 | `"abc"` | `datetime_from_date_parsing` |
| moment-07 | `"2026-02-30T13:00:00Z"` | `datetime_from_date_parsing` |
| moment-08 | `"2026-11-15T24:00:00Z"` | `datetime_from_date_parsing` |
| moment-09 | `"2026-11-15T13:00:00+24:00"` | `datetime_from_date_parsing` |
| moment-10 | `"2026-11-15T13:00:00+23:59"` | vale `2026-11-14T13:01:00Z` |
| moment-11 | `"2026-11-15T13:00:00−0400"` | vale `2026-11-15T17:00:00Z` |
| moment-12 | `"2026-11-15T13:00:00-04"` | `datetime_from_date_parsing` |
| moment-13 | `"2026-11-15T13:00:00,5Z"` | vale con `.500000` |
| moment-14 | `"2026-11-15T13:00:00.Z"` | `datetime_from_date_parsing` |
| moment-15 | `true` | `datetime_type` |
| moment-16 | `"0000-01-01T00:00:00Z"` | `datetime_parsing` |
| moment-17 | `"9999-12-31T23:59:59Z"` | vale |
| moment-18 ★ | `"9999-12-31T23:59:59-04:00"` | `datetime_parsing` |
| moment-19 ★ | `"0001-01-01T00:00:00+04:00"` | `datetime_parsing` |
| moment-20 | `"2026-11-15T13:00:00Z "`, con un espacio detrás | `datetime_from_date_parsing` |

### Número como instante

Cuenta segundos desde 1970 en UTC. Si es mayor que 20000000000, o menor que -20000000000, cuenta milésimas de segundo. Se redondea a la millonésima. Un texto es un número si trae un signo opcional y dígitos con un punto opcional: `"5"`, `"-5"`, `"5.5"`. `"1e3"`, `"1_000"` y `"5 "` no lo son.

| Caso | Llega | Resultado |
|---|---|---|
| moment-21 | `1763164800` | vale `2025-11-15T00:00:00Z` |
| moment-22 | `20000000000` | vale `2603-10-11T11:33:20Z` |
| moment-23 | `20000000001` | vale `1970-08-20T11:33:20.001000Z` |
| moment-24 | `1.1234567` | vale `1970-01-01T00:00:01.123457Z` |
| moment-25 | `"-0.5"` | vale `1969-12-31T23:59:59.500000Z` |
| moment-26 | `"1e3"` | `datetime_from_date_parsing` |
| moment-27 | `253402300800000`, el año 10000 | `datetime_parsing` |
| moment-28 | `-62135596800001`, el año 0 | `datetime_parsing` |
| moment-29 | `"253402300800000"`, el año 10000 en un texto | `datetime_from_date_parsing` |
| moment-30 | `"-62135596800001"`, el año 0 en un texto | `datetime_parsing` |
| moment-31 | `"0000-01-01"`, sin zona | `timezone_aware` |
| moment-32 ★ | `-1.25` | vale `1969-12-31T23:59:58.750000Z` |

## Número con decimales

Vale un número, `true` (1), `false` (0) y un texto con espacios alrededor o sin ellos: signo, dígitos, punto, exponente y un `_` suelto entre dos dígitos.

| Caso | Llega | Resultado |
|---|---|---|
| number-01 | `"40.5"`, `" 41 "`, `"4.2e1"` y `"4_3"` | valen 40.5, 41, 42 y 43 |
| number-02 | `true` | vale 1 |
| number-03 | `"abc"`, `""`, `"1,5"` y `"0x10"` | `float_parsing`, `Tiene que ser un número` |
| number-04 | `null`, una lista o un objeto, donde es obligatorio | `float_type`, el mismo texto |

Un peso tiene hasta un decimal; si no, `value_error` con `El peso tiene que ser un número finito con un decimal como máximo` y `ctx` `{"error": {}}`.

**El peso de una persona**, declarado o de la balanza, además es mayor que 0 y no pasa de 300 kg, con 300 incluido (Pacha, 2026-12-30). Si no: `less_than_equal`, `Tiene que ser 300 o menos`, con `{"le": 300}`, o `greater_than`, `Tiene que ser mayor que 0`, con `{"gt": 0}`. Si falla uno, no se miran los decimales. `"nan"` e `"inf"` son `less_than_equal`. Lo que ya estaba guardado no se mira, y los límites de las categorías no tienen este tope.

Un puntaje va de 0 a 10 con hasta cuatro decimales. Primero se miran los límites, y si fallan no se miran los decimales: `value_error` con `El puntaje tiene que ser un número finito con 4 decimales como máximo`.

| Caso | Llega | Resultado |
|---|---|---|
| number-05 | Un peso `40.05` | `value_error` |
| number-06 | Los pesos `"inf"` y `"nan"` | `value_error` |
| number-07 | El peso `1e999`; su `input` es libre | `value_error` |
| number-08 | El peso `0.1` | vale |
| number-09 | Un puntaje `9.1234` | vale |
| number-10 | Un puntaje `9.12345` | `value_error` |
| number-11 | Los puntajes `10` y `0` | valen |
| number-12 | Un puntaje `10.1` | `less_than_equal`, `Tiene que ser 10 o menos`, con `{"le": 10}` |
| number-13 | Un puntaje `-0.1` | `greater_than_equal`, `Tiene que ser 0 o más`, con `{"ge": 0}` |
| number-14 | Un puntaje `10.12345` | solo `less_than_equal` |
| number-15 | El puntaje `"nan"` | `less_than_equal` |

## La consulta

Lo que va detrás del `?`. Un error lleva `loc` `["query", "tournament_id"]` y `input` con el texto que llegó. En el mismo 422 van primero los errores de la ruta, después los de la consulta en el orden del contrato y después los del cuerpo. Enteros, listas cerradas y sí o no se leen como en el cuerpo.

| Caso | Situación | Resultado |
|---|---|---|
| query-01 | `tournament_id=`, vacío | 422 `int_parsing` con `input` `""`: no es como si faltara |
| query-02 | `tournament_id` llega dos veces | vale el último |
| query-03 | Un nombre que no está en el contrato | se ignora |
| query-04 | `gender=MALE` | 422 `enum`, `Tiene que ser uno de: 'male' o 'female'` |
| query-05 | `has_registrants=si` | 422 `bool_parsing` |
| query-06 | `has_registrants=YES` | vale `true` |
| query-07 | Fallan los cinco | los cinco errores, en el orden del contrato |
| query-08 | Fallan la ruta, la consulta y el cuerpo | los tres errores, en ese orden |
| query-09 | Token inválido y consulta mala | 401 |
| query-10 | `tournament_id=+1.0`, donde `+` es un espacio | vale 1 |
| query-11 | `tournament_id=2147483648` | 422 `less_than_equal` |
