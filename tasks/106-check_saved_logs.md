# 106. Comprobar que los errores quedan en los registros de Cloudflare

## Lograr

Saber si un error escrito dentro del Durable Object se puede leer después en el panel de Cloudflare. Si `pacha-hub` se cae, ese registro es el único lugar donde queda, y `GROUPS.md` cuenta con él para no tener una tabla de alertas.

Ya se sabe, y no hay que repetirlo:

- `wrangler tail` muestra un `console.error` del objeto mientras ocurre (2026-12-30). No dice si queda guardado.
- El plan gratis guarda los registros [siete días](https://developers.cloudflare.com/observability/pricing/) (leído el 2026-12-30). No hace falta esperarlos.
- La alerta de prueba, pedida a la API en producción, llegó a Telegram (2026-12-30).

No se espera un error 500 de verdad ni se provoca uno en producción. Se usa un Worker temporal:

1. Publica en la cuenta pacha2881 uno con otro nombre, con un Durable Object que haga `console.error` con un texto inventado. Copia de `wrangler.jsonc` `compatibility_date` y `observability`, para probar el mismo ajuste.
2. Llámalo una vez, sin `wrangler tail` abierto, y espera unos minutos.
3. Busca el texto en el panel de Cloudflare, en los registros de ese Worker. Anota cuánto tardó en aparecer y si sale como error.
4. Borra el Worker temporal.

## Leer

- Leer: `wrangler.jsonc`
- Leer: `rules/alerts.md`

Y en `GROUPS.md`, la parte «Alertas».

## Listo cuando

- El texto se vio en los registros guardados, no en vivo, y `GROUPS.md` lo dice en lugar de «No se miró si queda guardado los 7 días».
- Si no aparece, `GROUPS.md` dice qué se vio, y el PR queda en borrador con una propuesta para Pacha: sin ese registro, un error se pierde cuando el hub está caído.
- El Worker temporal ya no existe.

## Necesita

- No es para una rutina: hace falta una sesión en la computadora de Pacha, con `wrangler` y el panel de Cloudflare abiertos en la cuenta pacha2881. Si no los tienes, para.
