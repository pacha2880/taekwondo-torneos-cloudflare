# Cuentas de las familias

Cómo entra una familia y cuándo se crea su cuenta está en `rules/family_access.md`; quién puede llamar cada operación, en `rules/access.md`; la forma de los 422, en `rules/validation.md` y `rules/fields.md`. Las cuentas no se borran.

## Sus datos

`id`, `email`, `name` e `is_active`. El correo y el nombre son privados: solo los ven la propia cuenta y un `ADMIN`. `firebase_uid` y `created_at` no salen nunca.

## Ver mi cuenta: `read_my_account`

Responde 200 con los datos de la cuenta del token. Sus casos son los `family` y los `keys` de `rules/family_access.md`.

## Ver las cuentas: `list_accounts`

Una lista por correo y después por `id`. El correo se ordena sin mayúsculas ni tildes, como dice «Comparar nombres» de `rules/athletes.md`.

Con `q` solo salen las que tienen ese texto en el correo o en el nombre, comparado igual y buscado en cada uno por separado. A `q` se le quitan los espacios de los costados. Si falta o queda vacío, salen todas.

| Caso | Situación | Resultado |
|---|---|---|
| accounts-01 | Sin `q` | todas, en orden y con todos sus datos, también las desactivadas |
| accounts-02 | `q=LUIS`, que está en dos correos | las dos; en minúsculas son iguales, así que por `id` |
| accounts-03 | `q=jose perez` | encuentra `José Pérez` |
| accounts-04 | `q=zoe` | una por el nombre y otra por el correo |
| accounts-05 | `q=strauss` | encuentra `Strauß` |
| accounts-06 | Con espacios alrededor | como sin ellos |
| accounts-07 | Vacío | todas |
| accounts-08 | `q=null`, y una no tiene nombre | lista vacía |
| accounts-09 | `%` | es una letra, no un comodín: lista vacía |
| accounts-10 | El `firebase_uid` de una | lista vacía |
| accounts-11 | No hay cuentas | lista vacía |
| accounts-12 | La mesa | 403, sin ningún correo ni nombre |
| accounts-13 | El pesaje | 403, igual |
| accounts-14 | Premiación | 403, igual |
| accounts-15 | Una familia | 403, igual |
| accounts-16 | Sin token | 401, igual |
| accounts-17 | Un usuario del equipo con rol `ADMIN` | 200 |
| accounts-18 | El final del correo y el comienzo del nombre | lista vacía |

## Desactivar o reactivar: `update_account`

Llega `is_active`, sí o no, obligatorio. Un campo de más no se admite. Después del formato, si la cuenta no existe: 404 `Cuenta no encontrada`. Responde 200 con sus datos. Vale desde el pedido siguiente, y sus atletas e inscripciones no cambian.

| Caso | Situación | Resultado |
|---|---|---|
| editaccount-01 | Desactivar | 200, `is_active` `false` |
| editaccount-02 | Reactivar | 200, `true` |
| editaccount-03 | Desactivar una ya desactivada | 200 |
| editaccount-04 | `"off"` | vale como no |
| editaccount-05 | La familia entra después de desactivarla | 401 `Token inválido` |
| editaccount-06 | La familia entra después de reactivarla | 200, la misma cuenta |
| editaccount-07 | No existe | 404 `Cuenta no encontrada` |
| editaccount-08 | `{}` | 422 `missing` |
| editaccount-09 | `null` | 422 `bool_type` |
| editaccount-10 | Llega también `email` | 422 `extra_forbidden`, y no cambia nada |
| editaccount-11 | La ruta y el campo mal | 422 con los dos, primero la ruta |
| editaccount-12 | La mesa | 403, y no cambia nada |
| editaccount-13 | El pesaje | 403, igual |
| editaccount-14 | La propia familia | 403, igual |
| editaccount-15 | Sin token | 401, igual |
| editaccount-16 | Un usuario del equipo con rol `ADMIN` | 200 |
| editaccount-17 | Un JSON roto, sin token | 422 `json_invalid` |
| editaccount-18 | Tiene un atleta, y hay otra cuenta | el atleta sigue siendo suyo y la otra no cambia |

## Vincular un atleta a una cuenta: `link_athlete_to_account`

Es la salida cuando una familia no puede crear un atleta porque su CI ya existe. Llega `account_id`, entero desde 1; un campo de más se ignora. Después del formato: el atleta no existe, 404 `Atleta no encontrado`; la cuenta no existe, 404 `Cuenta no encontrada`.

Si ya era de otra cuenta, pasa a esta. Responde 200 con los datos del atleta (`rules/athletes.md`), sin las tres listas de quien lo guarda. Ningún otro dato cambia.

| Caso | Situación | Resultado |
|---|---|---|
| link-01 | No tenía cuenta | 200, y queda en esa |
| link-02 | Tenía otra, y la nueva está desactivada | 200, y pasa a la nueva |
| link-03 | Ya estaba en esa | 200 |
| link-04 | La cuenta anterior lo pide después | 404 `Atleta no encontrado`, sin ningún dato |
| link-05 | La cuenta nueva lo pide después | 200 |
| link-06 | El atleta no existe | 404 `Atleta no encontrado` |
| link-07 | La cuenta no existe | 404 `Cuenta no encontrada`, y no cambia nada |
| link-08 | No existe ninguno de los dos | 404 `Atleta no encontrado` |
| link-09 | `{}` | 422 `missing` |
| link-10 | La ruta y el campo mal | 422 con los dos, primero la ruta |
| link-11 | `account_id` `null` | 422 `int_type`: para quitarlo está `unlink_athlete_from_account` |
| link-12 | Llega también `name` | se ignora |
| link-13 | Está inscrito, con el torneo en curso | 200; la inscripción no cambia, tampoco quién la hizo |
| link-14 | La cuenta ya tiene 200 atletas | 200: ese tope es solo para lo que crea la familia |
| link-15 | La mesa | 403, sin ningún dato, y no cambia nada |
| link-16 | El pesaje | 403, igual |
| link-17 | Una familia | 403, igual |
| link-18 | Sin token | 401, igual |
| link-19 | Un usuario del equipo con rol `ADMIN` | 200 |
| link-20 | Un JSON roto, sin token | 422 `json_invalid` |

## Desvincular: `unlink_athlete_from_account`

El atleta queda sin cuenta. Responde 200 con sus datos, como al vincular. Si no existe: 404 `Atleta no encontrado`.

| Caso | Situación | Resultado |
|---|---|---|
| unlink-01 | Tenía cuenta | 200, `account_id` `null` |
| unlink-02 | No tenía | 200 |
| unlink-03 | Está inscrito, con el torneo en curso | 200; la inscripción no cambia |
| unlink-04 | La cuenta tiene otro atleta | el otro sigue siendo suyo |
| unlink-05 | No existe | 404 |
| unlink-06 | La ruta no es un número | 422 `int_parsing` |
| unlink-07 | La mesa | 403, sin ningún dato, y no cambia nada |
| unlink-08 | El pesaje | 403, igual |
| unlink-09 | Su familia | 403, igual |
| unlink-10 | Sin token | 401, igual |
| unlink-11 | Un usuario del equipo con rol `ADMIN` | 200 |
| unlink-12 | Su familia lo pide después | 404 `Atleta no encontrado`, sin ningún dato |
