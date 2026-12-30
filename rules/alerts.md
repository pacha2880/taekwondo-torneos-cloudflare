# Alertas a quien mantiene el servidor

Un aviso corto que sale por HTTP a un servicio de alertas, y de ahí a Telegram. Es para quien mantiene el servidor, no para quien usa la API. Los casos mandan a un servicio inventado.

Pacha lo aprobó el 2026-12-30. Los casos con ★ no coinciden con la API anterior a propósito, y ninguna partida grabada pasa por aquí.

## A dónde sale

Un `POST` con un cuerpo JSON a la dirección `ALERTS_URL`, con la cabecera `Authorization: Bearer <ALERTS_KEY>`. No se siguen redirecciones, porque la clave iría a otra dirección, y se espera la respuesta 10 segundos como mucho. Cualquier 2xx vale.

Las dos variables son secretas. Si falta una, no hay alertas configuradas y todo lo demás funciona igual. La clave no sale nunca en una respuesta, en un registro ni en el cuerpo de una alerta.

| Campo | Qué lleva |
|---|---|
| `nivel` | `error` si pide hacer algo; `info` si no |
| `titulo` | qué pasó |
| `detalle` | en un error, el nombre de la operación, como `list_clubs` |
| `clave` | en un error, `<tipo de error>@<operación>`: el servicio junta las repetidas, no la API |

**Privacidad.** Una alerta sale a un servicio ajeno. Nunca lleva el mensaje del error, la dirección pedida, su consulta ni el cuerpo: ahí viajan nombres y CI de menores.

## Un error inesperado: 500

Primero se registra el error, como hasta ahora; después sale la alerta. La respuesta no cambia ni espera al servicio de alertas. Si la alerta no sale, queda en el registro `No salió una alerta: ` y el motivo, y no se intenta de nuevo.

| Caso | Situación | Respuesta | Alerta |
|---|---|---|---|
| alert-09 | Una operación falla con un `Error` | 500 `Internal Server Error` | `error`, `Error 500 en la API: Error`, con el nombre de la operación y su clave |
| alert-10 | Lo mismo, sin alertas configuradas | la misma, y el error queda en el registro | ninguna |
| alert-11 | El servicio responde 401 | la misma | sale una vez; se registra `No salió una alerta: El servicio de alertas respondió 401` |
| alert-12 | No se puede llegar al servicio | la misma | se registra `No salió una alerta: No se pudo contactar al servicio de alertas` |
| alert-13 | El servicio tarda | la misma, antes de que el servicio conteste | sale |
| alert-14 | Un pedido rechazado: el club no existe | 404 | ninguna |
| alert-15 | Falla buscar un atleta por su CI | 500 | dice `list_athletes`; ni el CI ni el mensaje del error |
| alert-16 | Falla ver el club 7 | 500 | dice `get_club`, sin el 7 |
| alert-17 | Una operación falla con un `TypeError` | 500 | `Error 500 en la API: TypeError`, y el tipo también en la clave |
| alert-18 | Falla una operación, está `ALERTS_URL` y falta `ALERTS_KEY` | 500 | ninguna |

## Los correos de cierre

Salen de la vuelta de `rules/outbox.md`, siempre con `nivel` `error` y `detalle` `closing_emails`. No llevan el correo, el nombre ni el texto de nadie. Cada una sale como mucho una vez por vuelta, aunque le pase a varios correos.

| Caso | Situación | `titulo` | `clave` |
|---|---|---|---|
| closing-33, closing-34 | Brevo rechaza la clave | `Brevo rechazó la clave: un correo de cierre quedó retenido` | `clave rechazada@closing_emails` |
| closing-30, closing-31, closing-38 | Un correo agota sus intentos | `Un correo de cierre agotó sus intentos: un administrador puede reintentarlo` | `intentos agotados@closing_emails` |
| closing-26, closing-57 | No se pudieron armar los de un torneo, o falla la vuelta | `Error en los correos de cierre: <tipo de error>` | `<tipo de error>@closing_emails` |

Los textos son nuevos: la API anterior mandaba el del registro, con la línea del código. Sin alertas configuradas, la vuelta hace lo mismo (closing-51).

## La alerta de prueba: `send_test_alert`

Solo un `ADMIN`. Espera al servicio y dice si llegó. No lee ni guarda nada del torneo, y lo que venga en el cuerpo no se mira. Manda `nivel` `info` y `titulo` `Alerta de prueba`, sin nada más. Si el servicio falla, su 502 no manda otra alerta.

| Caso | Situación | Resultado |
|---|---|---|
| alert-01 | El servicio la acepta | 204, sin cuerpo |
| alert-19 | El servicio la acepta con un 202 | 204 |
| alert-20 | El pedido trae un cuerpo que no es un JSON | 204: no se mira |
| alert-02 | Sin token | 401 `No autenticado: falta el token de acceso`, y no sale nada |
| alert-03 | La mesa | 403 `No tienes permiso para esta acción`, y no sale nada |
| alert-04 | Falta `ALERTS_URL` | 409 `Las alertas no están configuradas en este servidor` |
| alert-05 ★ | Está `ALERTS_URL` y falta `ALERTS_KEY` | 409, el mismo texto. La API anterior no arrancaba |
| alert-06 | El servicio responde 401 | 502 `El servicio de alertas respondió 401` |
| alert-07 | El servicio responde una redirección | 502 `El servicio de alertas respondió 302` |
| alert-08 ★ | No se puede llegar al servicio, o no contesta en 10 segundos | 502 `No se pudo contactar al servicio de alertas`. La API anterior agregaba entre paréntesis el nombre de un error de Python |

El caso prueba solo que no se puede llegar. Los 10 segundos se prueban en `test/`.

## Una versión nueva

La avisa el CI al terminar de publicar, no la API: el Durable Object se duerme y despierta muchas veces al día, y su arranque no dice nada. Es `info`, `Versión <versión> en marcha`, con la de `rules/service.md`, y lleva `clave` y `cada_minutos` para que repetir una publicación no repita el aviso en 30 días. Si no sale, la publicación vale igual y queda una advertencia en el CI.

## Lo que no avisa

- Que el servidor esté caído, que Cloudflare corte un pedido o que la base no abra: eso pasa fuera de la API. Le toca a un vigilante externo.
- Que el servicio de alertas esté caído. El error queda en los registros de Cloudflare, que se guardan 7 días.
- Un correo de cierre que falla y se va a repetir solo: no pide hacer nada. Queda en el registro.
