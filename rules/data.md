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
