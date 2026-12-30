# 13. Iniciar sesión

Operación: `login`

## Lograr

El administrador y el equipo entran con usuario y contraseña, y reciben un token de 8 horas.

- Crear: `src/passwords.ts`. Guardar y comprobar una contraseña. Lo van a usar crear y editar usuarios.

Cuatro cosas que no se ven en los casos:

- `scryptSync` de `node:crypto` rechaza estos números si no se le sube `maxmem`: pide algo más de 32 MB.
- Todo corre en el Durable Object, como el resto de la API. En el Worker, Cloudflare lo corta.
- Cuando no hay usuario, o es el administrador con otra contraseña, se calcula igual. Pruébalo en `test/`: un caso no mide el tiempo.
- El tope es el Rate Limiting de Cloudflare. Se llama dentro de la operación, con `await` y antes de leer el formulario; `GROUPS.md` dice por qué. En `wrangler.jsonc`: `"ratelimits": [{ "name": "LOGIN_LIMIT", "namespace_id": "1101", "simple": { "limit": 30, "period": 60 } }]`. Se usa con `const { success } = await env.LOGIN_LIMIT.limit({ key: conexión })`. La forma corta de una IPv6 (`::`) hay que completarla antes de cortar los 64 bits. Las pruebas locales ya lo traen.

`ADMIN_PASSWORD` se agrega a `secrets.required` en `wrangler.jsonc`. Las pruebas ya la tienen en `vitest.config.ts`.

## Leer

- Leer: `rules/team.md`
- Leer: `rules/data.md`
- Leer: `rules/access.md`
- Leer: `src/access.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/problems.ts`
- Leer: `src/validation.ts`
- Leer: `src/operations/undo_forfeit.ts`
- Leer: `wrangler.jsonc`

Y `npm run contract -- login`.

## Listo cuando

- `npm run cases -- login read_current_user` pasa: un caso del tope usa las dos.
- `npm run judge -- login` pasa.
- En `test/` está probado que un usuario que no existe también calcula una contraseña.

## Necesita

La tarea 12. Se puede hacer a la vez que la 14.

El secreto `ADMIN_PASSWORD` ya está en Cloudflare: se comprobó antes de unir esta tarea.
