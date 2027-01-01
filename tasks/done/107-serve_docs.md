# 107. La documentación interactiva, en `/docs`

## Lograr

Que quien usa la API pueda leerla y probarla desde el navegador, como en la API anterior. Hoy estas direcciones responden 404 (visto en producción el 2026-12-30):

| Dirección | Qué da |
|---|---|
| `/docs` | la página interactiva, Swagger UI, con el botón *Authorize* |
| `/redoc` | la misma información en ReDoc, para leer |
| `/openapi.json` | el contrato |
| `/` | 307 a `/docs` |

Las cuatro son públicas, sin token, como en la anterior. Pacha la pidió el 2026-12-30.

Cómo:

- Swagger UI y ReDoc se cargan de jsDelivr con una página HTML corta, igual que hacía FastAPI. Así no se suma ninguna dependencia. A diferencia de FastAPI, con la versión exacta y su `integrity`.
- El contrato sale de `contract/openapi.json`: no se copia a mano en otro lado.
- `info.version` dice la versión publicada, la misma que `/health`.
- Ninguna de las cuatro llama al Durable Object: son archivos fijos y no tienen que gastar su cupo. Mira primero los archivos estáticos de Cloudflare (`assets` en `wrangler.jsonc`), en la documentación oficial.
- La descripción del contrato todavía habla del servidor anterior: que el primer pedido tarda 30 a 50 segundos, la versión `0.x` y un `CHANGELOG` de otro repo. Corrige solo ese texto.

## Leer

- Leer: `rules/service.md`
- Leer: `src/index.ts`
- Leer: `wrangler.jsonc`
- Leer: `scripts/published.mjs`

## Listo cuando

- `rules/service.md` tiene una sección para estas direcciones, y una prueba en `test/` que primero salió en rojo.
- En `wrangler dev`, abierto en un navegador: `/docs` muestra las 92 operaciones, *Authorize* inicia sesión con el usuario administrador local y una operación protegida responde 200 desde la página. `/redoc` también abre.
- `scripts/published.mjs` comprueba en producción que `/docs` y `/openapi.json` responden 200.
- `CONTRACT.md` ya no la nombra en «Para Pacha», y `OPERATIONS.md` dice dónde está.

## Necesita

- Nada antes. Toca `rules/`, `contract/` y `scripts/`: lleva la etiqueta `cambia-reglas`, con el pedido de Pacha de arriba como su sí.
