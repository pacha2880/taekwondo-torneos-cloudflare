# 114. Sin correos de cierre: la familia ve en la página que está inscrita

## Lograr

**Decidido el 2026-12-31: no se envían correos.** Pacha se lo preguntó a quien organiza el torneo, que había pedido los correos. Prefiere algo más fácil: un aviso en la misma página de que ya está inscrito, sin correo.

El código de los correos se queda, apagado. No hace daño: sin `BREVO_API_KEY` y `MAIL_FROM`, que no están en GitHub, los correos se arman, quedan `HELD` y no sale ninguno, y todo lo demás funciona igual (`closing-20`, `closing-21`). `list_outbox` y `retry_outbox` son contrato publicado: no se quitan.

Lo que falta es que el repo lo diga y deje de pedirlos:

1. **El aviso en la página.** Lo hace el frontend, que es otro repo, y la API ya da los datos: `list_my_registrations`, con `tournament_id`, trae las inscripciones de los atletas de la cuenta. En `CONTRACT.md` queda anotado como pendiente del frontend, con esa operación. Comprueba que la respuesta alcanza para mostrar el atleta, el torneo y la categoría; si falta algo, pregúntale a Pacha antes de cambiar el contrato.
2. **La decisión** va a `MEMORY.md`, con su porqué. `OPERATIONS.md` dice que los correos están apagados a propósito y cómo se activarían. En `CONTRACT.md`, los secretos de Brevo salen de lo que falta configurar.
3. **El aviso del CI.** `scripts/deploy.mjs` avisa en cada publicación que no salen correos. Deja de avisar si faltan los dos secretos, y avisa si está uno solo, que es un error de configuración.
4. **gap-ax** dice que no aplica mientras los correos estén apagados, y apunta a lo de abajo.

## Si algún día se activan

No se hace en esta tarea. Pasa a `MEMORY.md`, resumido, para no volver a buscarlo:

- **Por dónde.** Pacha no tiene dominio propio. Brevo con uno (300 envíos por día gratis; el dominio, unos 10 a 15 dólares al año) ya está programado y es lo que menos cae en spam. Sin dominio: un Gmail nuevo con Apps Script (100 por día, y hay que programarlo). Un Gmail como remitente en Brevo tiene riesgo alto de spam, porque Brevo reemplaza la dirección. Resend no gana nada frente a Brevo y Cloudflare es pago. Las cifras se buscaron el 2026-12-30.
- **Una caída del servicio no gasta intentos.** Pacha dijo que sí el 2026-12-30: con un 429, un 5xx o sin poder llegar, el correo sigue `PENDING` sin sumar un intento; se espera 1, 5, 15 y 30 minutos, y después cada hora; y sale una sola alerta si pasa de 5 minutos. Cambia partidas `closing-…`.
- **A quién contestar.** Los correos dicen «comunícate con el organizador», pero no cómo, y no llevan `Reply-To`.
- Los retenidos de antes no salen solos: esperan un `retry_outbox` (`closing-27`), que enviaría también los de torneos viejos si se reintentan.

## Leer

- Leer: `src/operations/list_my_registrations.ts`
- Leer: `scripts/deploy.mjs`

De `OPERATIONS.md`, la parte «Los correos de cierre».

## Listo cuando

- Los cuatro puntos están hechos, sin cambiar `src/`, `cases/` ni `judge/`.
- La publicación ya no avisa que faltan los correos.

## Necesita

Nada. Toca `rules/` y `scripts/`: lleva la etiqueta `cambia-reglas`, con la decisión de arriba como el sí.
