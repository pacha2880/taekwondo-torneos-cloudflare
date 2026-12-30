# Datos: cómo se guardan y cómo salen

Las tablas están en `src/schema.sql`. La base vive entera en un solo objeto, que atiende los cambios de a uno. Una operación que falla no deja nada guardado.

| Dato | En la base | En la respuesta |
|---|---|---|
| Listas cerradas (`status`, `gender`, `win_method`, roles) | MAYÚSCULAS: `IN_PROGRESS` | minúsculas: `in_progress` |
| Sí o no | 0 o 1 | `false` o `true` |
| Hora, siempre UTC | `2026-10-01 00:02:07.938000`, con seis decimales | `2026-10-01T00:02:07.938000Z`; sin decimales si son todos cero |
| `generated_at` de una llave | igual que las demás | sin la `Z` final |
| Fecha | `2026-11-15` | `2026-11-15` |

## Nombre completo de una categoría

Se arma al leer, con las partes unidas por ` · ` y saltando las vacías:

| Categoría | Partes |
|---|---|
| Combate y Festival | grupo de grado, `age_label`, género, `weight_label` |
| Poomsae | `Poomsae`, grupo de grado, `age_label`, género |

El género es `Masculino` o `Femenino`. Ejemplo: `Única · Cadete · Masculino · Hasta 40 kg`.

## Tipos de categoría

| Tipo | Cómo se reconoce |
|---|---|
| Poomsae | `discipline` es `POOMSAE` |
| Festival | su división de edad tiene `position` 0 |
| Combate | las demás |

## Orden de los textos

Se comparan por el código de cada letra, sin reglas de idioma: `Zorros` va antes que `aguila`, y `aguila` antes que `Águila`.

## Contraseñas

En `password_hash` va el resultado de scrypt con N 32768, r 8 y p 3, de 32 bytes, sobre la contraseña en UTF-8 y una sal al azar de 16 bytes, distinta cada vez que se guarda:

`scrypt$32768$8$3$<sal en base64>$<resultado en base64>`

Al comprobar una contraseña se usan los tres números guardados en esa fila, no los de hoy: así se pueden subir después sin dejar a nadie afuera. Un `password_hash` que no tiene esta forma no coincide con ninguna contraseña.

Las pruebas guardan contraseñas con números más chicos, para no tardar.
