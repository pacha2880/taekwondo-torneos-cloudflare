# 114. Correos de cierre: decidir si se envían y por dónde, y que aguanten una caída

## Lograr

Dos partes. La primera termina en una pregunta a Pacha; la segunda se hace solo si contesta que los correos siguen. Pacha pidió las dos el 2026-12-30.

**No es urgente ni bloquea nada.** Sin `BREVO_API_KEY` y `MAIL_FROM`, que hoy no están en GitHub, los correos se arman, quedan `HELD` y no sale ninguno; cerrar las inscripciones, el torneo y todo lo demás funciona igual (`closing-20`, `closing-21`). Hay que decidirlo antes de cargar esos secretos. Los retenidos no salen solos al cargarlos: esperan un `retry_outbox` (`closing-27`).

## Primera parte: el debate

¿Hace falta enviar correos? Si hace falta, ¿por dónde? Pacha no tiene dominio propio.

| Opción | Gratis por día | ¿Dominio? | A favor | En contra |
|---|---|---|---|---|
| A. No enviar | sin tope | no | nada que caiga en spam ni que se corte. La familia ve sus inscripciones en la página, y el organizador manda un solo mensaje al grupo de WhatsApp: «Ya cerraron las inscripciones, revisen a sus atletas» | la API ya da los datos (`list_my_registrations`), pero la página los tiene que mostrar; quien no la abre no se entera |
| B. Brevo con un dominio propio | 300 | sí, unos 10 a 15 dólares al año | ya está programado; es lo que menos cae en spam | hay que comprarlo y agregarle los registros de Brevo |
| C. Brevo con un Gmail de remitente | 300 | no | ya está programado; alcanza para probar | Brevo reemplaza la dirección por una suya, que parece extraña: riesgo alto de spam |
| D. Un Gmail nuevo, solo para los torneos, con Apps Script | 100 | no | sale de Gmail de verdad, y las respuestas llegan ahí | hay que programarlo y bajar el tope diario; Google puede frenar una cuenta nueva que envía muchos de golpe |
| E. Resend | 100, y 3.000 al mes | sí | | no gana nada frente a Brevo |
| F. Cloudflare | no tiene; 5 dólares al mes con 3.000 incluidos | sí | todo en un solo lugar | es pago |

**De dónde se parte:** A ya, con el correo apagado; si después hace falta, B cuando haya dominio, o D si no lo hay. Es lo que recomendó la conversación con Pacha del 2026-12-30, no una decisión suya.

Lo que hay que tener en cuenta:

- El tope de Brevo cuenta envíos, no personas, y es de toda la cuenta. Cada cierre gasta uno por familia y uno del organizador: 80 familias son 81.
- Gmail pide menos de 0,3 % de quejas. Con 80 correos, una sola ya es 1,25 %.
- Los correos llevan nombres de menores. Compara también por qué empresas pasan y dónde quedan guardados.
- Si se elige no enviar, compara dejar el código apagado con borrarlo. `list_outbox` y `retry_outbox` son contrato publicado: no se quitan. Las listas se arman igual aunque no salgan, y quedan en la bandeja.

Comprueba las cifras de la tabla en la página de cada servicio, con la fecha: se buscaron el 2026-12-30 y cambian.

## Segunda parte: solo si los correos siguen

**1. Una caída del servicio no gasta intentos.** Cierra gap-ax; Pacha dijo que sí el 2026-12-30. Hoy cada minuto de caída gasta un intento del primer pendiente: a los 5 queda `FAILED` y sigue el próximo, unos 12 correos por hora.

- Con un 429, un 5xx o sin poder llegar, el correo sigue `PENDING`, sin sumar un intento, y la vuelta se corta.
- La próxima vuelta espera 1, 5, 15 y 30 minutos, y después cada hora. Vuelve a empezar cuando un correo sale. Un torneo por cerrar no espera: se arma a su hora.
- Una sola alerta por caída, cuando pasa de 5 minutos.
- `retry_outbox` sigue empezando una vuelta enseguida.
- Un fallo propio del correo, como un 400 por una dirección mal escrita, sigue sumando intentos y queda `FAILED` al quinto.

**2. A quién contestar.** Los correos dicen «comunícate con el organizador», pero no cómo, y no llevan `Reply-To`: con la dirección de Brevo la respuesta se pierde. Llevan los dos, con el contacto que diga Pacha.

**3. El servicio elegido,** si no es Brevo, con su tope diario.

Las partidas `closing-…` graban los correos y sus intentos. Cuenta cuántas cambian, haz el mismo cambio en `dev` de la API anterior y vuelve a grabar esa clase. No saltes partidas.

## Leer

- Leer: `rules/outbox.md`
- Leer: `src/closing_emails.ts`
- Leer: `src/closing_rounds.ts`
- Leer: `src/email_service.ts`

De `README.md`, la parte «Los correos de cierre».

## Listo cuando

- **Primera parte:** un PR en borrador que empieza con «Espera a Pacha:», la recomendación y una sola pregunta. No cambia `src/`.
- **Si no se envían:** la decisión está en `MEMORY.md` y gap-ax dice que no aplica mientras estén apagados. La segunda parte no se hace.
- **Si se envían:** hay casos, primero en rojo, para una caída de una hora con varios pendientes, que salen todos cuando vuelve; cada espera; la alerta única; una caída con un torneo que cierra en el medio; y un 400, que sigue igual. La regla está en `rules/outbox.md`, gap-ax ya no está en `rules/gaps.md`, y pasa el juez con las partidas nuevas.
- Antes del primer torneo de verdad con correos, uno de prueba llegó a la bandeja de entrada, no a spam, en Gmail y en Outlook.

## Necesita

- La respuesta de Pacha para la segunda parte, y que cargue él los secretos.
- El repo `taekwondo-tournament-manager`, para la segunda parte. Toca `rules/`, `cases/` y `judge/`: lleva la etiqueta `cambia-reglas`.
