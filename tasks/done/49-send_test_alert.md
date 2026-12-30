# 49. Avisar los errores del servidor

Operación: `send_test_alert`

## Lograr

Quien mantiene el servidor recibe un aviso por cada error 500, y un administrador puede mandar uno de prueba.

- Crear: `src/alerts.ts`. Armar y mandar una alerta. Lo usan la operación y `src/api.ts`, y lo va a usar el envío de correos del grupo 9.

Lo que no se ve en los casos:

- La alerta de un 500 sale desde el `onError` de `src/api.ts`, después de registrar el error y sin esperarla. Para que termine después de responder, pásala por el `ctx.waitUntil` del Durable Object: `createApi` hoy no lo recibe, y las pruebas lo llaman con dos argumentos.
- El nombre de la operación está en `contract/routes.json`. En Hono 5 la ruta que coincidió la da `routePath(http)`, de `hono/route`.
- `ALERTS_URL` y `ALERTS_KEY` pueden faltar: no van en `secrets.required`, porque sin ellas no se publicaría. Por eso `wrangler types` no las conoce y su tipo se escribe a mano, como opcionales. Se leen de `env` en cada pedido, y se llama al `fetch` global: así los casos ponen su servicio inventado.
- En `wrangler.jsonc` se agrega `"compatibility_flags": ["global_fetch_strictly_public"]`; `GROUPS.md` dice por qué.
- El aviso de versión nueva ya lo manda el CI. Aquí no se escribe.

## Leer

- Leer: `rules/alerts.md`
- Leer: `cases/alert_service.ts`
- Leer: `src/api.ts`
- Leer: `src/database.ts`
- Leer: `src/problems.ts`
- Leer: `src/operations/delete_registration.ts`
- Leer: `wrangler.jsonc`

Y `npm run contract -- send_test_alert`.

## Listo cuando

- `npm run cases -- send_test_alert list_clubs get_club list_athletes` pasa: los casos de un 500 hacen fallar esas operaciones. En rojo ya pasan tres, alert-10, alert-14 y alert-18: cuidan lo que hoy está bien.
- En `test/` está probado que un servicio que no contesta se abandona a los 10 segundos, sin que la prueba los espere.
- `npm run judge -- list_clubs get_club list_athletes` pasa. `send_test_alert` no tiene partidas: el juez no la prueba y no hace falta que sume pasos.

## Necesita

Nada. Sin los secretos `ALERTS_URL` y `ALERTS_KEY` se hace, se une y se publica igual: los pone Pacha con una sesión en su computadora.
