# 12. Iniciar sesión

Operación: `login`

## Lograr

El administrador y el equipo entran con usuario y contraseña, y reciben un token de 8 horas.

- Crear: `src/passwords.ts`. Guardar y comprobar una contraseña. Lo van a usar crear y editar usuarios.

Tres cosas que no se ven en los casos:

- `scryptSync` de `node:crypto` rechaza estos números si no se le sube `maxmem`: pide algo más de 32 MB.
- Todo corre en el Durable Object, como el resto de la API. En el Worker, Cloudflare lo corta.
- Cuando no hay usuario, o es el administrador con otra contraseña, se calcula igual. Pruébalo en `test/`: un caso no mide el tiempo.

`ADMIN_PASSWORD` se agrega a `secrets.required` en `wrangler.jsonc`. Las pruebas ya la tienen en `vitest.config.ts`.

## Leer

- Leer: `rules/team.md`
- Leer: `rules/data.md`
- Leer: `rules/access.md`
- Leer: `src/access.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/problems.ts`
- Leer: `wrangler.jsonc`

Y `npm run contract -- login`.

## Listo cuando

- `npm run cases -- login` pasa.
- `npm run judge -- login` pasa.
- En `test/` está probado que un usuario que no existe también calcula una contraseña.

## Necesita

El secreto `ADMIN_PASSWORD` en Cloudflare: `npx wrangler secret list --name taekwondo-torneos` tiene que mostrarlo. Sin él no se publica nada, ni esta operación ni las demás. Lo escribe Pacha; si falta, pídeselo y sigue con la tarea 13.
