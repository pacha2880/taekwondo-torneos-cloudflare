# 90. Enviar los correos de cierre y reintentarlos

Operación: `retry_outbox`

## Lograr

Al cerrar las inscripciones, cada cuenta recibe la lista de sus atletas y el organizador una copia. Un administrador puede reintentar los que no salieron.

- Crear: `src/email_service.ts`. Hablar con Brevo, como `src/alerts.ts` habla con el servicio de alertas.
- Crear: `src/closing_emails.ts`. Armar los correos, enviarlos y calcular la próxima vuelta.
- Cambiar: `alarm()` en `src/database.ts`, y `open_registration`, `close_registration` y `update_tournament`, que vuelven a calcular la alarma después de guardar.

Lo que no se ve en los casos:

- `alarm()` no lanza nunca: Cloudflare la repite 6 veces y después la olvida. Un error se registra, se avisa y la próxima vuelta queda puesta igual. `GROUPS.md` dice el resto de lo que hay que saber de las alarmas.
- Usa la misma `LiveBoards` y la misma `LiveStreams` que las operaciones, que hoy se crean dentro de `createApi`. Al terminar la vuelta se llama a `announceChanges` (closing-25).
- Anotar un correo se guarda con `liveBoards.saveWhatIsNotShown`, y reintentar también. Un correo se anota apenas sale, no todos al final. Entre uno y otro entran pedidos: nada de una transacción que cruce un `await`.
- Mientras corre `alarm()`, `getAlarm()` da nulo. Para no adelantar un reintento, las tres operaciones de inscripciones respetan la hora ya puesta (closing-55).
- `closing_emails_queued_at` y la fecha límite llevan seis decimales, y la alarma va en milisegundos (closing-54).
- Una vuelta envía 40 correos como mucho; si quedan, la próxima es un minuto después. Las alertas también son una por clase y por vuelta: entre todo no se pasa de 50 pedidos.
- Al crearse el objeto se mira `getAlarm()`, con `blockConcurrencyWhile`, y si no hay ninguna se calcula solo por los torneos. Suma filas cada vez que despierta: corrige `readOnWaking` en `test/quota.test.ts` y su cuenta en `QUOTA.md`.
- `BREVO_API_KEY`, `MAIL_FROM` y `ORGANIZER_EMAIL` pueden faltar: no van en `secrets.required`, y su tipo se escribe a mano, como opcionales. Se leen de `env` en cada vuelta y se llama al `fetch` global. El CI ya los pasa a Cloudflare.
- El `console.error` de una vuelta no lleva el correo ni el nombre de nadie: dice el `id` del correo.

## Leer

- Leer: `rules/outbox.md`
- Leer: `rules/alerts.md`
- Leer: `judge/alarm.ts`
- Leer: `judge/email_service.ts`
- Leer: `src/alerts.ts`
- Leer: `src/api.ts`
- Leer: `src/database.ts`
- Leer: `src/outbox.ts`

El nombre de una categoría lo arma `categoryName`, de `src/category_name.ts`. De `GROUPS.md`, solo «Grupo 9, correos de cierre». Y `npm run contract -- retry_outbox`.

## Listo cuando

- `npm run cases -- retry_outbox list_outbox open_registration close_registration update_tournament stream_live_board` pasa.
- `npm run judge -- retry_outbox` pasa, y el resumen trae pasos de `closing_emails`.
- En `test/` está probado que Brevo se abandona a los 10 segundos, sin que la prueba los espere; que un error inesperado en la vuelta deja puesta la próxima; que un objeto que despierta sin alarma, con un torneo por cerrar, la pone; y que con alguien mirando la pantalla en vivo, enviar un correo no hace leer los combates de nuevo.

## Necesita

La tarea 89. Sin los secretos de Brevo se hace, se une y se publica igual: los pone Pacha en GitHub.
