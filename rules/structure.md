# Estructura de categorías

Un torneo tiene grupos de grado, divisiones de edad y límites de peso. De ahí salen todas sus categorías.

## Cómo se arma

- **Grupos de grado**, por `position` desde 0. Cada uno va desde su `from_grade` hasta el grado anterior al del grupo siguiente; el último, hasta `dan`. Los grados, de menor a mayor: `kup_10`, `kup_9`, `kup_8`, `kup_7`, `kup_6`, `kup_5`, `kup_4`, `kup_3`, `kup_2`, `kup_1`, `dan`.
- **Divisiones de edad**, por `position` desde 0. Cada una va desde su `from_age` hasta un año antes de la siguiente; la última no tiene tope. La de `position` 0 es Festival, de 0 a 9 años: es fija y no se envía.
- **Límites de peso** de cada división y género, por `position` desde 0. Con N límites hay N + 1 categorías, y sin límites, una.

### Peso de cada categoría

| `weight_position` | `min_weight` | `max_weight` | `weight_label` |
|---|---|---|---|
| 0, y no hay límites | `null` | `null` | `Todos los pesos` |
| 0, y hay límites | `null` | su límite | `Hasta 26 kg` |
| las del medio | el límite anterior más 0,1 | su límite | `26.1–29 kg` |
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

Cómo se reemplaza está en `rules/structure_update.md`.
