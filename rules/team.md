# Entrar y equipo

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`; cómo se guarda una contraseña, en `rules/data.md`.

## Distinto de la API anterior

Pacha lo decidió el 2026-12-30. Los casos marcados con ★ no coinciden con la API anterior a propósito, y las partidas grabadas no los muestran.

- `login` tiene un tope de pedidos por conexión.
- En `login`, el `Content-Type` vale también en mayúsculas y con `charset`.
- El nombre de un usuario nuevo se recorta, y uno de solo espacios se rechaza. Dos nombres que solo se diferencian en la mayúscula de una letra con tilde chocan.
- Un formulario roto, un archivo donde va un texto o un texto con medio emoji dan un error claro en español.
- Los usuarios del equipo de la API anterior no se copian: sus contraseñas están en argon2, que Cloudflare no tiene. Se crean de nuevo.

## Palabras

- **Administrador:** el de las variables `ADMIN_USERNAME` y `ADMIN_PASSWORD`. No tiene fila en `team_users` y no aparece en la lista.
- **Usuario del equipo:** una fila de `team_users`, activa si `is_active` es 1. No se borra: se desactiva.
- **Sus datos:** `id`, `username`, `roles` e `is_active`. Lo que se guarda de la contraseña no sale nunca. La contraseña, solo en el `input` de un 422 y a quien la envió.

Los roles salen siempre en orden alfabético: `admin`, `awards`, `control_table`, `inspector`, `weigh_in`.

## Iniciar sesión: `login`

Recibe un formulario con `username` y `password`. La cabecera `Authorization` no se mira.

Después del tope de tamaño de `rules/service.md` y antes de leer el formulario, se cuenta el pedido: una misma conexión puede hacer 30 por minuto, entre buenos y malos. El que pasa el tope recibe 429 `Demasiados intentos. Espera un minuto y vuelve a probar`. La conexión es la cabecera `CF-Connecting-IP`, que en producción pone Cloudflare y nadie puede falsear; un pedido sin ella no se cuenta. De una dirección IPv6 cuentan solo los primeros 64 bits, porque una misma conexión puede cambiar los demás en cada pedido. La cuenta de Cloudflare es aproximada: puede dejar pasar alguno de más o cortar un poco antes.

1. Si `username` es igual al del administrador, solo vale `ADMIN_PASSWORD`. No se busca en `team_users`.
2. Si no, se busca en `team_users`. Tiene que estar activo y la contraseña tiene que coincidir.

Los dos textos se comparan tal como llegan: cuentan las mayúsculas y los espacios, y no se recortan. Cuando no hay usuario con quien comparar, se calcula igual una contraseña guardada cualquiera: si respondiera antes, se sabría qué usuarios existen.

Responde 200 con `access_token`, `token_type` `bearer`, `expires_in` 28800 y `roles`. El token lleva lo que dice `rules/access.md`: `sub`, `iat` con la hora actual en segundos enteros, `exp` 28800 segundos después y `team` en `true` solo si es del equipo. Lleva además `roles`, para quien lo quiera leer; el servidor no los usa.

| Caso | Situación | Resultado |
|---|---|---|
| login-01 | El administrador | 200, `roles` `["admin"]` y un token sin `team` |
| login-02 | Un usuario del equipo con dos roles | 200, los dos en orden y un token con `team` |
| login-03 | Contraseña equivocada | 401 `Usuario o contraseña incorrectos`, con `WWW-Authenticate: Bearer` |
| login-04 | El usuario no existe | 401, el mismo texto |
| login-05 | Está desactivado y la contraseña es la suya | 401, el mismo texto |
| login-06 | El administrador, con otra contraseña | 401, el mismo texto |
| login-07 | Un usuario del equipo que se llama como el administrador, con su contraseña | 401, el mismo texto |
| login-08 | El usuario con otra mayúscula | 401, el mismo texto |
| login-09 | El usuario con un espacio delante | 401, el mismo texto |
| login-10 | La contraseña con un espacio detrás | 401, el mismo texto |
| login-11 | La contraseña con otra mayúscula | 401, el mismo texto |
| login-12 | Un token inválido en `Authorization` | 200 |
| login-13 | Hay un usuario del equipo que se llama como el administrador, y llega la contraseña del administrador | 200 como administrador |
| login-26 ★ | Es el pedido 31 del minuto desde la misma conexión, con la contraseña bien | 429 `Demasiados intentos. Espera un minuto y vuelve a probar` |
| login-27 | Es el pedido 30 | 200 |
| login-28 | Otra conexión ya pasó el tope | 200 |
| login-29 | Su conexión pasó el tope y llama a otra operación | 200 |
| login-30 ★ | Es el pedido 31, y el formulario está vacío | 429, el mismo texto |
| login-35 ★ | Es el pedido 31: los otros 30 llegaron desde `2001:db8::5` y este desde `2001:db8:0:0:5:6:7:8` | 429, el mismo texto |
| login-36 | Los otros 30 llegaron desde `2001:db8:0:2::5` y este desde `2001:db8:0:3::5` | 200 |
| login-38 | Llegan 31 pedidos sin la cabecera | 200 |

### El formulario

Un campo que falta es un error `missing`, `Falta este campo`, con `loc` `["body", "username"]` e `input` `null`. No es como en un cuerpo JSON, donde `input` es el cuerpo entero.

El `Content-Type` vale en mayúsculas o minúsculas, con `charset` o sin él.

| Caso | Situación | Resultado |
|---|---|---|
| login-14 | Falta `password` | 422 con ese campo |
| login-15 | `password` llega vacío | 422, como si faltara |
| login-16 | Cuerpo vacío | 422 con los dos campos, primero `username` |
| login-17 | Llega un JSON, aunque esté bien | 422 con los dos campos |
| login-18 | Llega un JSON roto | 422 con los dos campos: aquí no hay `json_invalid` |
| login-19 | Sin `Content-Type` | 422 con los dos campos |
| login-20 | `multipart/form-data` | vale |
| login-21 | `Content-Type` con `charset` | vale |
| login-22 | `username` llega dos veces | vale el último |
| login-23 | Un campo de más, como `grant_type` | se ignora |
| login-24 | Una contraseña con bytes que no son UTF-8 | 401, el mismo texto que login-03 |
| login-25 | Una contraseña con `+` y con `%2B` | un espacio y un signo más |
| login-31 ★ | `Content-Type` en mayúsculas y con `charset` | vale |
| login-32 ★ | Un `multipart/form-data` que no dice su `boundary` | 400 `No se pudo leer el formulario` |
| login-34 ★ | Un `multipart/form-data` cortado por la mitad | 400, el mismo texto |
| login-33 ★ | `username` y `password` llegan como archivos | 422 `string_type`, `Tiene que ser un texto`, con `input` `null`: un error por cada uno, primero `username` |
| login-37 ★ | Solo `username` llega como archivo | 422 con ese campo |

## Quién soy: `read_current_user`

Responde 200 con `username` y `roles` de quien envía el token, leídos de la base en ese momento.

| Caso | Situación | Resultado |
|---|---|---|
| me-01 | El administrador | `admin`, con el rol `admin` |
| me-02 | Un usuario del equipo con dos roles | los dos, en orden |
| me-03 | El token dice un rol que en la base no tiene | sale el de la base |
| me-04 | Un usuario del equipo que se llama como el administrador | sus roles, no `admin` |
| me-05 | Sin token | 401 `No autenticado: falta el token de acceso` |
| me-06 | Está desactivado | 401 `Token inválido` |
| me-07 | Cualquier rol, como `inspector` | 200 |

## Ver el equipo: `list_team_users`

Una lista con los datos de cada usuario, por `id`.

| Caso | Situación | Resultado |
|---|---|---|
| users-01 | Hay activos y desactivados | salen todos, solo con sus cuatro datos |
| users-02 | No hay ninguno | lista vacía: el administrador no figura |
| users-03 | La pide la mesa | 403 `No tienes permiso para esta acción` |
| users-04 | Sin token | 401 `No autenticado: falta el token de acceso` |
| users-05 | La pide un usuario del equipo con rol `ADMIN` | 200 |

## Crear un usuario: `create_team_user`

| Campo | Qué acepta |
|---|---|
| `username` | texto de 1 a 60 caracteres, contados después de quitarle los espacios de los costados |
| `password` | texto de 8 a 128 caracteres; no se recorta |
| `roles` | lista de 1 a 5 roles, sin repetir; si se repite uno, `value_error` con `Un rol no puede repetirse` |

El nombre no puede ser el de otro usuario ni el del administrador, sin importar las mayúsculas, tampoco las de letras con tilde: 409 `Ya existe un usuario con ese nombre`. Se compara ya recortado. Si todo está bien, se guarda recortado y activo y responde 201 con sus datos.

| Caso | Situación | Resultado |
|---|---|---|
| create-01 | Todo bien | 201, activo, y la contraseña no sale en la respuesta |
| create-02 | Recién creado, inicia sesión | 200 con sus roles |
| create-03 | Los cinco roles, desordenados | 201, en orden |
| create-04 | El nombre ya existe | 409 |
| create-05 | Ya existe con otra mayúscula | 409 |
| create-06 | Ya existe, pero está desactivado | 409 |
| create-07 | El nombre del administrador, en mayúsculas | 409 |
| create-08 ★ | Un nombre con espacios alrededor | 201, y se guarda sin ellos |
| create-09 | El nombre ya existe y la contraseña es corta | 422 |
| create-10 | `id` e `is_active` en `false`, que no son campos de esta operación | 201: se ignoran y nace activo |
| create-11 | La mesa | 403 `No tienes permiso para esta acción` |
| create-12 | Sin token | 401 `No autenticado: falta el token de acceso` |
| create-13 | Un usuario del equipo con rol `ADMIN` | 201 |
| create-14 | Un nombre de 60 emojis | 201: cada emoji es un carácter |
| create-15 | Una contraseña de 8 emojis | 201 |
| create-16 | Una contraseña de 128 caracteres | 201 |
| create-17 | La misma contraseña que otro usuario | 201, y lo guardado es distinto |
| create-18 ★ | El nombre de otro usuario, con espacios alrededor | 409 |
| create-19 ★ | El nombre de otro usuario, con otra mayúscula en una letra con tilde: `Ñandú` y `ñANDÚ` | 409; así era con Postgres, y la grabación corrió en SQLite |
| create-20 ★ | Un nombre de 60 caracteres, con espacios alrededor | 201 |
| create-22 ★ | El nombre del administrador, con otra mayúscula y espacios alrededor | 409 |
| create-21 | Una contraseña con espacios en los costados | 201, y se guarda con ellos |

## Editar un usuario: `update_team_user`

Cambia `password`, `roles` o `is_active`, con los mismos límites que al crear. Un campo que falta o llega `null` no cambia. Los roles que llegan reemplazan la lista entera. Responde 200 con sus datos.

A diferencia de crear, un campo que no es uno de esos tres es un error: `extra_forbidden`, `Este campo no existe`.

| Caso | Situación | Resultado |
|---|---|---|
| update-01 | `{}` | 200 y no cambia nada |
| update-02 | Los tres campos en `null` | 200 y no cambia nada |
| update-03 | Roles nuevos, con uno que ya tenía | 200 y quedan solo los nuevos |
| update-04 | Contraseña nueva: inicia sesión con ella | 200 |
| update-05 | Contraseña nueva: inicia sesión con la anterior | 401 `Usuario o contraseña incorrectos` |
| update-06 | Contraseña nueva: usa un token que ya tenía | sigue valiendo |
| update-07 | Se desactiva | 200, y conserva sus roles |
| update-08 | Se desactiva y usa un token que ya tenía | 401 `Token inválido` |
| update-09 | Se desactiva y se vuelve a activar | inicia sesión con la contraseña de antes |
| update-10 | Le cambian los roles y usa un token que ya tenía | valen los roles nuevos |
| update-11 | El usuario no existe | 404 `Usuario no encontrado` |
| update-12 | El usuario no existe y un campo está mal | 422 |
| update-13 | Llega `username` | 422 `extra_forbidden` |
| update-14 | La mesa | 403 `No tienes permiso para esta acción` |
| update-15 | Sin token | 401 `No autenticado: falta el token de acceso` |
| update-16 | Un usuario con rol `ADMIN` se lo quita a sí mismo | 200, y ya no puede ver el equipo: 403 |
| update-17 | Cambian solo los roles | la contraseña sigue siendo la misma |
| update-18 | Los tres campos a la vez | 200 y cambian los tres |
