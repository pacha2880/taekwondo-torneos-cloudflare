# Entrada de las familias: quién es y con qué token

Las familias, instructores y atletas entran con Firebase, no con `login`. Su token solo sirve en las rutas de `/account`: `read_my_account`, `list_my_athletes`, `create_my_athlete`, `read_my_athlete`, `update_my_athlete`, `list_my_athlete_eligible_categories`, `list_my_registrations`, `create_my_registration` y `delete_my_registration`. El token del administrador y del equipo no sirve ahí. Ese otro token está en `rules/access.md`; el orden de las comprobaciones, en `rules/validation.md`.

## El token

Va en la misma cabecera. Es un JWT con `alg` `RS256` y un `kid` que no está vacío en su encabezado. Cualquier otro se trata como un token de `rules/access.md`. El proyecto es la variable `FIREBASE_PROJECT_ID`.

| Campo | Qué tiene que ser |
|---|---|
| firma | de la clave de Google que se llama como su `kid` |
| `exp` | obligatorio; no vencido |
| `iat`, `auth_time` | obligatorios; no en el futuro |
| `aud` | el proyecto |
| `iss` | `https://securetoken.google.com/` y el proyecto |
| `sub` | un texto de 1 a 128 caracteres: es quién es |

Se aceptan 30 segundos de diferencia de reloj en `exp`, `iat` y `auth_time`; vencido hace 30 segundos exactos ya no vale. Firebase no manda `nbf`: no se mira. Si algo falla, 401 `Token inválido`, también si el token está mal armado. Se mira en este orden:

1. La firma.
2. Que estén todos los campos obligatorios.
3. `iat`.
4. `exp`: vencido, el texto es `El token venció; inicia sesión de nuevo`.
5. Los demás.

Ni el token ni el correo van en los registros, tampoco cuando falla el pedido a Google (family-13, family-33 y keys-08).

Sin `FIREBASE_PROJECT_ID`, todo token de familia es inválido y no se le pide nada a Google.

El correo es `email`: un texto de 1 a 254 caracteres. Está verificado solo si `email_verified` es `true`.

## Entrar a `/account`

En este orden:

1. Sin token, o con una cabecera que no empieza con `Bearer`: 401 `No autenticado: falta el token de acceso`.
2. Un token de `rules/access.md`: si es válido, 403 `Esta acción es solo para cuentas`, sin mirar si el usuario existe o está activo. Si no, su 401.
3. El token de familia no vale: 401.
4. No tiene correo o no está verificado: 403 `Verifica tu correo para continuar`. No se guarda nada.
5. Se busca la cuenta por `firebase_uid`. Si no hay, se crea, activa y con la hora de ahora en `created_at`. El correo no la identifica: dos cuentas pueden tener el mismo.
6. `email` y `name` quedan como los trae el token, si cambiaron. `name` se corta en 120 caracteres; vacío, ausente o que no es un texto queda `null`. No se le quitan espacios.
7. La cuenta está desactivada: 401 `Token inválido`. Lo del paso 6 queda guardado.

La cuenta queda guardada aunque después el pedido termine en error.

| Caso | Situación | Resultado |
|---|---|---|
| family-01 | La primera vez | 200, y se crea la cuenta |
| family-02 | Sin token | 401 con `WWW-Authenticate: Bearer` |
| family-03 | La cabecera no empieza con `Bearer` | 401, el mismo texto |
| family-04 | El administrador | 403 `Esta acción es solo para cuentas` |
| family-05 | La mesa | 403, el mismo texto |
| family-06 | Un usuario del equipo inactivo | 403, el mismo texto |
| family-07 | Token del administrador vencido | 401 `El token venció; inicia sesión de nuevo` |
| family-08 | Token del equipo con firma ajena | 401 `Token inválido` |
| family-09 | Texto que no es un JWT | 401, y no se le pide nada a Google |
| family-10 | Token de familia sin `kid` | igual |
| family-11 | `kid` vacío | igual |
| family-12 | Un `kid` que Google no tiene | 401 |
| family-13 | Firmado con otra clave | 401 |
| family-14 | Le cambiaron `sub` después de firmarlo | 401 |
| family-15 | Vencido hace 40 segundos | 401 `El token venció; inicia sesión de nuevo`, con `WWW-Authenticate: Bearer` |
| family-16 | Vencido hace 20 segundos | 200 |
| family-17 | Vencido y con firma ajena | 401 `Token inválido` |
| family-18 | `iat` 40 segundos en el futuro | 401 |
| family-19 | `iat` 20 segundos en el futuro | 200 |
| family-20 | `auth_time` 40 segundos en el futuro | 401 |
| family-21 | `auth_time` 20 segundos en el futuro | 200 |
| family-22 | Sin `auth_time` | 401 |
| family-23 | Sin `exp` | 401 `Token inválido` |
| family-24 | Sin `iat` | 401 |
| family-25 | De otro proyecto, por `aud` | 401 |
| family-26 | De otro proyecto, por `iss` | 401 |
| family-27 | Vencido y de otro proyecto | 401 `El token venció; inicia sesión de nuevo` |
| family-28 | `sub` vacío | 401 |
| family-29 | Sin `sub` | 401 |
| family-30 | `sub` de 129 caracteres | 401 |
| family-31 | `sub` de 128 | 200 |
| family-32 | Sin correo | 403 `Verifica tu correo para continuar`, y no se crea la cuenta |
| family-33 | Correo sin verificar | igual |
| family-34 | `email_verified` es el texto `"true"` | igual |
| family-35 | Correo de 255 caracteres | igual |
| family-36 | Correo de 254 | 200 |
| family-37 | Falta `FIREBASE_PROJECT_ID` | 401 `Token inválido`, y no se le pide nada a Google |
| family-38 | La cuenta está desactivada y el correo cambió | 401 `Token inválido`, y el correo nuevo queda guardado |
| family-39 | Vuelve con otro correo y otro nombre | 200, la misma cuenta con los nuevos |
| family-40 | Vuelve sin nombre | `name` `null` |
| family-41 | Nombre de 121 caracteres | se guardan 120 |
| family-42 | Nombre de 121 emojis | se guardan 120: cada emoji es un carácter |
| family-43 | Nombre vacío | `null` |
| family-44 | Nombre que es un número | `null` |
| family-45 | Nombre con espacios y correo con mayúsculas | tal como llegan |
| family-46 | Otra persona con el correo de una cuenta que ya existe | otra cuenta |
| family-47 | La primera vez, y pide un atleta que no existe | 404, y la cuenta queda creada |
| family-48 | La primera vez, y el cuerpo no cumple el formato | 422, y la cuenta queda creada |
| family-49 | El cuerpo no es JSON | 422, y no se crea nada |
| family-50 | Correo sin verificar y la ruta mal | 403 |
| family-51 | Entra dos veces | una sola cuenta |
| family-52 | Tres pedidos a la vez, los primeros de todos | los tres 200, una sola cuenta y un solo pedido a Google |
| family-53 | Una cuenta cambió dos veces de nombre, y entra otra persona | la nueva tiene el `id` siguiente: cambiar una no gasta ninguno |
| family-54 | La firma no es base64 | 401 `Token inválido` |
| family-55 | Le falta la firma: solo dos partes | 401 |
| family-56 | Los datos no son base64 y la firma está vacía | 401 |
| family-57 | `kid` es un número | 401, y no se le pide nada a Google |
| family-58 | Vencido y sin `auth_time` | 401 `Token inválido` |
| family-59 | Vencido y con `iat` en el futuro | 401 `Token inválido` |
| family-60 | Vencido y con `sub` vacío | 401 `El token venció; inicia sesión de nuevo` |

## En el resto de la API

El token de familia se comprueba igual, pero no se mira el correo ni la cuenta, y no se crea ninguna. Si vale:

- Donde el token es opcional, es como no enviar ninguno.
- Donde hace falta un rol, y en `read_current_user`: 403 `No tienes permiso para esta acción`.

Donde el token se ignora, tampoco se comprueba.

| Caso | Situación | Resultado |
|---|---|---|
| outside-01 | Ve un torneo | 200, y no se crea la cuenta |
| outside-02 | Un torneo en preparación | 404 `Torneo no encontrado` |
| outside-03 | Los inscritos, con las inscripciones abiertas | 403 `La lista de inscritos se publica al cerrar las inscripciones` |
| outside-04 | Crea un club | 403, y no se crea nada |
| outside-05 | Llama un combate | 403 |
| outside-06 | `read_current_user` | 403 |
| outside-07 | Token opcional, vencido | 401 `El token venció; inicia sesión de nuevo` |
| outside-08 | Token opcional, de otro proyecto | 401 `Token inválido` |
| outside-09 | Los podios, con firma ajena | 200, y no se le pide nada a Google |
| outside-10 | Ve un torneo con el correo sin verificar | 200 |
| outside-11 | Ve un torneo con la cuenta desactivada | 200 |
| outside-12 | Ve un torneo y Google no contesta | 503 |
| outside-13 | Crea un club y Google no contesta | 503 |
| outside-14 | Crea un club con firma ajena | 401 `Token inválido` |
| outside-15 | La pantalla en vivo | 200 |
| outside-16 | Ve un torneo y falta `FIREBASE_PROJECT_ID` | 401 `Token inválido` |
| outside-17 | Ve un torneo con una firma que no es base64 | 401 `Token inválido` |

## Las claves de Google

Son públicas y cambian cada tanto. Se bajan con `GET` de `https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com`: un JSON con `keys`, una lista de claves en formato JWK, cada una con su `kid`.

- Se guardan todas juntas y valen una hora desde que se bajaron, aunque el objeto se duerma. No se piden en cada pedido.
- Se piden de nuevo cuando pasó la hora o cuando llega un `kid` que no está, y como mucho una vez por minuto, haya salido bien o mal. Si el objeto se durmió, olvida que salió mal y puede pedirlas antes. Las nuevas reemplazan a todas las anteriores.
- Pedirlas sale mal si Google no contesta en 3 segundos, si responde algo que no es 200, también una redirección, o si la lista llega vacía o alguna de sus claves no se puede usar. Lo que había queda como estaba.
- Mientras se están pidiendo, los demás pedidos que las necesitan esperan esa misma respuesta.

Un `kid` guardado y dentro de la hora se usa siempre, sin mirar nada más. Si no, y la última vez que se pidieron salió mal: 503 `No se pudo verificar la sesión; intenta de nuevo`. Si salió bien, ese `kid` no existe: 401 `Token inválido`.

| Caso | Situación | Resultado |
|---|---|---|
| keys-01 | Otro pedido 59 minutos y 59 segundos después | 200, sin pedirlas de nuevo |
| keys-02 | Una hora después | 200, pidiéndolas |
| keys-03 | Como keys-01, y el objeto se durmió en el medio | 200, sin pedirlas de nuevo |
| keys-04 | Como keys-02, y el objeto se durmió en el medio | 200, pidiéndolas |
| keys-05 | Una clave nueva, 59 segundos después de la última vez | 401, sin pedirlas |
| keys-06 | Lo mismo, 60 segundos después | 200, pidiéndolas |
| keys-07 | Un `kid` que no existe a los 60 segundos, y otra vez 59 después | 401, sin pedirlas la segunda |
| keys-08 | No se llega a Google | 503 |
| keys-09 | Google tarda más de 3 segundos | 503 |
| keys-10 | Google responde 500 | 503 |
| keys-11 | Google redirige | 503, sin seguirlo |
| keys-12 | No llega un JSON | 503 |
| keys-13 | Llega una lista vacía | 503 |
| keys-14 | Llega una clave incompleta | 503 |
| keys-15 | Salió mal, y otro pedido 59 segundos después | 503, sin pedirlas |
| keys-16 | Lo mismo, 60 segundos después | 200, pidiéndolas |
| keys-17 | Pasó la hora y Google no contesta | 503: una clave vieja ya no vale |
| keys-18 | Un `kid` desconocido y Google no contesta | 503 |
| keys-19 | Después de keys-18, un `kid` guardado | 200, sin pedirlas |
| keys-20 | Google cambió la clave, y vuelve un token de la anterior | 401 |
| keys-21 | Como keys-05, y el objeto se durmió en el medio | 401, sin pedirlas |
| keys-22 | Llega una clave buena y una incompleta | 503 |
| keys-23 | Como keys-19, un minuto después de que salió mal | 200, sin pedirlas |
