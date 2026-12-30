# 92. Entrar como familia

Operación: `read_my_account`

## Lograr

Una familia entra con su token de Firebase y ve su cuenta. Es la base de las otras doce, y también cambia qué hace ese token en las operaciones que ya existen.

- Crear: `src/google_keys.ts`. Pedir, guardar y encontrar las claves de Google.
- Crear: `src/family_token.ts`. Leer y comprobar un token de familia.
- Crear: `src/accounts.ts`. Quién es la familia: buscar, crear o actualizar su cuenta.
- Cambiar: `src/access.ts`. Todo pasa por `identifyIfTokenSent` y `requireRequester`: ninguna operación publicada tiene que cambiar.

Lo que no se ve en los casos:

- Las claves se guardan con `storage.kv`, que no necesita una tabla: `src/schema.sql` no cambia. También van en la memoria del objeto, para no leerlas en cada pedido. `GROUPS.md` dice por qué.
- Guardarlas, y crear o actualizar la cuenta, va con `liveBoards.saveWhatIsNotShown`: `storage.kv` también mueve `total_changes()`, y sin eso la pantalla en vivo lee todo de nuevo. Si el correo y el nombre son los que ya estaban, no se escribe nada.
- La firma se comprueba con `crypto.subtle`: `importKey` en formato `jwk` y `verify`, con `RSASSA-PKCS1-v1_5` y `SHA-256`. No hace falta `node:crypto` ni otra dependencia.
- Mientras se espera a Google entran otros pedidos. Los que necesitan las claves esperan la misma promesa; si no, los primeros de la mañana recibirían 401 (family-52).
- `INSERT … ON CONFLICT DO UPDATE` gasta un `id` aunque solo actualice (family-53).
- Un `kid` desconocido puede venir de cualquiera: por eso el tope de una vez por minuto.
- `FIREBASE_PROJECT_ID` puede faltar: no va en `secrets.required` de `wrangler.jsonc`, y su tipo se escribe a mano como opcional, igual que `ALERTS_URL` en `src/alerts.ts`. El CI ya lo pasa a Cloudflare.
- Si falla el pedido a Google se registra el motivo, nunca el token ni el correo.

## Leer

- Leer: `rules/family_access.md`
- Leer: `rules/access.md`
- Leer: `src/access.ts`
- Leer: `src/alerts.ts`
- Leer: `src/api.ts`

Y `npm run contract -- read_my_account`.

## Listo cuando

- `npm run cases` entero pasa: hay casos `outside` en operaciones que ya estaban. Cinco pasan antes de escribir nada, y está bien: outside-08, outside-09, outside-14, outside-16 y outside-17 cuidan que un token malo siga sin entrar.
- `npm run judge -- read_my_account get_tournament list_category_registrants list_athletes list_clubs read_current_user` pasa.
- En `test/` está probado que con alguien mirando la pantalla en vivo, que entre una familia nueva no hace leer los combates de nuevo.

## Necesita

Nada. Sin `FIREBASE_PROJECT_ID` en GitHub se hace, se une y se publica igual: lo pone Pacha.
