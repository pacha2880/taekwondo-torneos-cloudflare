# El servicio

## Está en marcha y qué versión: `health_check`

`GET /health`, sin token. Comprueba que la base abre y responde 200 con `status`, siempre `ok`, y `version`, la versión publicada.

La versión es `1.0.0-beta.<número>`: el número es la cantidad de commits de `main`, así que crece solo en cada publicación. La primera parte está en `package.json`. `beta` quiere decir que sigue la migración: cuando esta API reemplace a la anterior se decide cómo sigue la cuenta. Fuera de lo publicado vale `local`.

Pacha pidió el 2026-12-30 que la versión avance con la migración. La API anterior tiene el mismo campo, con su propio número.

| Caso | Situación | Resultado |
|---|---|---|
| health-01 ★ | Sin token | 200 con `status` `ok` y la versión |
| health-02 ★ | Con un token inválido | 200: no se mira |

## La documentación

Cuatro direcciones públicas, sin token, para leer y probar la API desde el navegador, como en la anterior. Pacha las pidió el 2026-12-30.

| Dirección | Resultado |
|---|---|
| `GET /docs` | 200 con Swagger UI: las 92 operaciones y el botón *Authorize*, que inicia sesión con `login` |
| `GET /redoc` | 200 con el mismo contrato en ReDoc, para leer |
| `GET /openapi.json` | 200 con `contract/openapi.json`; su `info.version` es la misma versión que da `/health` |
| `GET /` | 307 a `/docs` |

Swagger UI y ReDoc se cargan de jsDelivr con la versión exacta y su `integrity`: si el archivo cambia, el navegador no lo ejecuta.

Son archivos fijos de `public/`, que Cloudflare sirve sin llamar al Worker ni al Durable Object, así que no gastan cupo. Por eso no llevan las cabeceras de CORS ni el `Vary` de la sección siguiente. Se prueba en `test/docs_pages.test.ts`, que pide los archivos por el binding `ASSETS` de `vitest.config.ts`, porque en Vitest el Worker va antes que ellos; `scripts/published.mjs` las pide en producción.

## Desde una página web (CORS)

Un navegador solo deja que una página de otra dirección use la API si la API la autoriza. Las autorizadas van en la variable `CORS_ORIGINS`, separadas por comas, o `*` para todas. No se mira el espacio de los costados ni una barra al final. Vacía, no se autoriza a ninguna.

Hoy solo se autoriza al frontend, `https://taekwondo-tournament-web.vercel.app`: lo pidió Pacha el 2026-12-30. La lista está en `wrangler.jsonc`. Ese frontend llama a la API desde su servidor, no desde el navegador, así que esto no lo frena, tampoco al probarlo en una computadora. No es una defensa: `curl` o cualquier servidor la siguen pudiendo llamar, y los datos los cuida el token.

| Situación | Resultado |
|---|---|
| Una dirección autorizada, en cualquier respuesta, también un error o la pantalla en vivo | `Access-Control-Allow-Origin` con esa dirección, o `*`, y `Access-Control-Expose-Headers: ETag` |
| Otra dirección, o sin la cabecera `Origin` | la misma respuesta, sin esas cabeceras |
| El `OPTIONS` con `Origin` y `Access-Control-Request-Method` que el navegador manda antes, de una autorizada | 204 con los métodos `GET, POST, PUT, PATCH, DELETE, OPTIONS`, las cabeceras `Authorization, Content-Type, If-None-Match` y 10 minutos para recordarlo |
| El mismo `OPTIONS`, de otra dirección | el 405 de siempre, sin esas cabeceras. La API anterior responde 400; el navegador bloquea igual |

Si hay alguna autorizada, toda respuesta lleva `Vary: Origin`. Se prueba en `test/cors.test.ts`.

## Un pedido demasiado grande

El cuerpo de un pedido puede pesar hasta 1 MB: 1.000.000 de bytes. Con uno más, 413 `El pedido es demasiado grande`. Se mira antes que nada, también antes que el token y que el tope de `login`, y no se termina de leer: alcanza con `Content-Length` o, si falta, con lo que ya llegó.

Sin este tope, un solo pedido sin token podía dejar sin memoria a la API entera. Pacha lo aprobó el 2026-12-30; la API anterior no lo tiene. El pedido más grande de uso normal, la estructura de categorías, pesa decenas de KB.

| Caso | Situación | Resultado |
|---|---|---|
| size-01 ★ | Sin token, un byte más que el tope | 413 |
| size-02 | Sin token, justo el tope | 401, como siempre |
| size-03 | Un `ADMIN` crea un club con justo el tope | 201 |
| size-04 ★ | Un `ADMIN` cambia el nombre de un club con un byte más | 413, y el nombre no cambia |
| size-05 ★ | `login` con un byte más | 413 |

Cuando falta `Content-Length` se prueba en `test/body_size.test.ts`.
