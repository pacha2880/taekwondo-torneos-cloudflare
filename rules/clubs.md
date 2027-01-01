# Clubes

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`.

Un club tiene `id` y `name`. No se borra. Ver los clubes es público y el token ni se mira.

## Distinto de la API anterior

El caso con ★ no coincide con la API anterior a propósito, y las partidas grabadas no lo muestran: un nombre con medio emoji daba un error 500. Ahora es el 422 que ya daba el equipo (`validation-53` de `rules/fields.md`).

## Ver los clubes: `list_clubs`

Una lista por nombre, en el orden de `rules/data.md`. No hay dos nombres idénticos.

| Caso | Situación | Resultado |
|---|---|---|
| clubs-01 | Varios, sin token | todos, por nombre: `Zorros`, `aguila`, `Águila` |
| clubs-02 | No hay ninguno | lista vacía |
| clubs-03 | Con un token vencido | 200: no se mira |
| clubs-04 | Un club con atletas, sin token | solo `id` y `name`, ningún dato de un atleta |

## Ver un club: `get_club`

| Caso | Situación | Resultado |
|---|---|---|
| club-01 | Existe, sin token | 200 con `id` y `name` |
| club-02 | No existe | 404 `Club no encontrado` |
| club-03 | Con un token inválido | 200: no se mira |
| club-04 | Un `id` que no es un número | 422 `int_parsing` |
| club-05 | Un `id` 0, con clubes de `id` mayor | 404 `Club no encontrado` |

## Crear un club: `create_club`

`name` es un texto de 1 a 120 caracteres, contados después de quitarle los espacios de los costados. Se guarda recortado.

No puede ser igual al de otro club: 409 `Ya existe un club con ese nombre`. Se compara como los atletas parecidos de `rules/athletes.md`, sin mirar mayúsculas, tildes ni espacios de más: `Tigres`, `tigres` y `TÍGRES` son el mismo club (Pacha, 2026-12-30). Los que ya estaban guardados no se tocan. Un campo de más se ignora. Responde 201 con el club.

| Caso | Situación | Resultado |
|---|---|---|
| newclub-01 | Todo bien | 201 y queda guardado |
| newclub-02 | Con espacios alrededor | 201, y se guarda sin ellos |
| newclub-03 | El nombre ya existe | 409 |
| newclub-04 | El nombre ya existe, con espacios alrededor | 409 |
| newclub-05 | Ya existe con otra mayúscula | 409 |
| newclub-18 | Ya existe sin esa tilde | 409 |
| newclub-19 | Ya existe, y llega con más espacios en medio | 409 |
| newclub-20 | Empieza igual que otro, `Zorros 2` | 201 |
| newclub-06 | 120 caracteres, con espacios alrededor | 201 |
| newclub-07 | 121 caracteres | 422 `string_too_long`, `Puede tener hasta 120 caracteres` |
| newclub-08 | Solo espacios | 422 `string_too_short`, `No puede quedar vacío` |
| newclub-09 | `null` | 422 `string_type` |
| newclub-10 | Falta `name` | 422 `missing` |
| newclub-11 | Llega también un `id` | 201: se ignora |
| newclub-12 | La mesa | 403 `No tienes permiso para esta acción` |
| newclub-13 | Sin token | 401 `No autenticado: falta el token de acceso` |
| newclub-14 | Un usuario del equipo con rol `ADMIN` | 201 |
| newclub-15 ★ | Un nombre con medio emoji, `"\ud800"` | 422 `string_type`, `Tiene que ser un texto` |
| newclub-16 | 120 emojis | 201: cada emoji es un carácter |
| newclub-17 | Un JSON roto, sin token | 422 `json_invalid` |

## Editar un club: `update_club`

Cambia `name`, con las mismas reglas que al crear; con su propio nombre no choca, salvo que de antes ya hubiera otro igual. Si falta o llega `null`, no cambia nada. Un campo de más se ignora. Responde 200 con el club.

| Caso | Situación | Resultado |
|---|---|---|
| editclub-01 | Nombre nuevo, con espacios alrededor | 200, y se guarda sin ellos |
| editclub-02 | `{}` | 200 y no cambia nada |
| editclub-03 | `null` | 200 y no cambia nada |
| editclub-04 | El mismo nombre que ya tenía | 200 |
| editclub-05 | El nombre de otro club | 409 `Ya existe un club con ese nombre`, y no cambia nada |
| editclub-06 | El de otro club, con otra mayúscula | 409, y no cambia nada |
| editclub-15 | El de otro club, con otra tilde y más espacios en medio | 409, y no cambia nada |
| editclub-16 | El suyo, con otras mayúsculas y tildes | 200, y se guarda como llegó |
| editclub-07 | No existe | 404 `Club no encontrado` |
| editclub-08 | No existe y el nombre está vacío | 422 |
| editclub-09 | No existe y el nombre es el de otro club | 404 |
| editclub-10 | La mesa | 403 `No tienes permiso para esta acción` |
| editclub-11 | Sin token | 401 `No autenticado: falta el token de acceso` |
| editclub-12 | Un club con atletas y el torneo en curso | 200, y el ranking muestra el nombre nuevo |
| editclub-13 | Llega solo un campo de más | 200 y no cambia nada |
| editclub-14 | Un JSON roto, sin token | 422 `json_invalid` |
