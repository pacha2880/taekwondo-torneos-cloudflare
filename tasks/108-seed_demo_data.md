# 108. Reiniciar y cargar los datos de prueba, también en Cloudflare

## Lograr

Que Pacha, solo y sin ayuda, deje la base de Cloudflare vacía o con los cinco torneos de prueba que cargaba la API anterior. Lo pidió el 2026-12-30: se siguen haciendo pruebas en la API publicada, y reiniciarla tiene que ser fácil.

- Crear: `scripts/seed_demo.mjs`
- Crear: `.github/workflows/reset_data.yml`

| Dónde | Cómo | Qué hace |
|---|---|---|
| Cloudflare | en GitHub, *Actions*, «Reiniciar los datos», *Run workflow*: elegir «con datos de prueba» o «vacía» y escribir `BORRAR` | borra todo lo publicado y, si se eligió, carga los datos |
| Local | `npm run seed` | borra la base de `wrangler dev` y carga los datos |

Pacha no copia ninguna clave ni abre una terminal para reiniciar Cloudflare.

El modelo es `seed_demo_api.py`, en la carpeta `scripts` de la API anterior, rama `dev`. Se reescribe en Node, sin dependencias: Python no se usa en este repo. Como aquel, carga todo llamando a la API con el usuario administrador, nunca escribiendo en la base: así los datos cumplen las reglas, y cargar prueba de paso la API.

Se conserva lo que deja cada torneo:

| Torneo | Categorías | Inscritos | Qué tiene |
|---|---:|---:|---|
| en preparación | las suyas | 0 | la estructura retocada y la fecha límite puesta |
| inscripciones abiertas | 6 | 23 | una categoría con un solo inscrito, dos de Festival sin CI y un atleta sin inscribir |
| pesaje | 6 | 19 | uno sin pesar, uno que no entró, uno con el segundo pesaje habilitado, uno descalificado, uno que entró en el segundo y el resto habilitado |
| en curso | 9 | 49 | 2 llaves terminadas, 4 a medias, 1 sin empezar y una de exhibición |
| finalizado | 5 | 21 | 4 llaves terminadas y una categoría con un solo inscrito |

Los nombres de las personas pueden ser otros: Node no repite el azar de Python. Sí tienen que ser siempre los mismos entre una carga y otra, y siempre inventados.

**El original falla cerca de fin de año, y esta no puede.** Crea el torneo con una fecha después de la límite y, ya con inscritos, lo pasa a una fecha anterior. Si cruza de año, la regla 4 de `rules/tournament_update.md` responde 409. Le pasa al torneo en curso desde fines de diciembre y al finalizado hasta marzo. Si la fecha cae en otro año, usa el 1 de enero del año en que se creó.

## Cómo se vacía Cloudflare

Por la API no se pueden borrar clubes, atletas ni torneos, y desde afuera no se llega a la base. Hace falta una puerta que esté cerrada siempre, salvo mientras corre el botón:

1. El trabajo de GitHub inventa una clave al azar y la guarda en Cloudflare como secreto `RESET_KEY`. Nunca la muestra.
2. Llama con ella a una ruta que no está en el contrato. Sin ese secreto, o con otra clave, la ruta responde el mismo 404 que una que no existe.
3. El Durable Object borra todo, también la alarma de los correos y lo que guarda en memoria, crea las tablas y responde con un token de administrador para cargar los datos.
4. Al terminar, también si algo falló, el trabajo borra `RESET_KEY` y comprueba que la ruta volvió a dar 404.

**El seguro para un torneo de verdad:** una variable nueva, `TEST_DATA`, en `wrangler.jsonc`. Con `yes`, que es como la deja esta tarea, el botón funciona. Al quitarla, se niega antes de tocar nada, y la API también. `CONTRACT.md` dice, en «Qué falta para reemplazar la API anterior», que hay que quitarla antes del primer torneo real.

No corre a la vez que una publicación: usa el mismo `concurrency` que el CI de `main`.

## Leer

- Leer: `rules/start.md`
- Leer: `rules/tournament_update.md`
- Leer: `package.json`
- Leer: `src/database.ts`
- Leer: `scripts/deploy.mjs`

## Listo cuando

- Una prueba en `test/` corre la carga contra la API y comprueba la tabla de arriba, con el reloj en tres días: 30 de diciembre, 5 de enero y 15 de junio. Sale en rojo si se quita el arreglo del cambio de año.
- Pruebas de la ruta: sin `RESET_KEY`, con otra clave y sin `TEST_DATA` no borra nada; con la buena, la base queda como recién creada, sin alarma, y el próximo `id` es 1.
- `npm run seed` contra `wrangler dev` termina bien dos veces seguidas.
- Después de publicar, el botón se corrió dos veces en Cloudflare, una de cada opción, y se vio en la API publicada: cinco torneos, y después ninguno. Antes de la primera, mira qué hay: si aparece algo que no es de prueba, para y pregúntale a Pacha.
- `OPERATIONS.md` tiene «Reiniciar los datos», con los pasos y los nombres exactos que se ven en GitHub, y dice cómo levantar la API en local, con qué usuario entrar. La clave local va en `.dev.vars`, que no se sube.

## Necesita

- Las tareas 109 y 121: cambian qué pesos, clubes y atletas sin CI se aceptan, y la carga nace ya con esas reglas.
- El repo `taekwondo-tournament-manager`, solo para leer. Toca `scripts/` y `.github/`: lleva la etiqueta `cambia-reglas`, con el pedido de Pacha de arriba como su sí.
