# 108. Cargar los datos de prueba

## Lograr

Un comando que deja una base local con los mismos cinco torneos de prueba que cargaba la API anterior, para probar todo sin crear nada a mano. Pacha lo pidió el 2026-12-30.

- Crear: `scripts/seed_demo.mjs`

| Comando | Qué hace |
|---|---|
| `npm run seed` | carga los datos en `wrangler dev`; si ya están, lo dice y no hace nada |
| `npm run seed -- --reset` | antes borra la base local entera |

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

**No carga en la API publicada.** Los clubes, los atletas y los torneos no se pueden borrar por la API, así que quedarían mezclados con los de un torneo de verdad. El comando solo acepta una dirección local. Tampoco se agrega una ruta que borre todo.

## Leer

- Leer: `rules/start.md`
- Leer: `rules/tournament_update.md`
- Leer: `package.json`

## Listo cuando

- Una prueba en `test/` corre la carga contra la API y comprueba la tabla de arriba, con el reloj en tres días: 30 de diciembre, 5 de enero y 15 de junio. Sale en rojo si se quita el arreglo del cambio de año.
- En una computadora, `npm run seed -- --reset` contra `wrangler dev` termina bien dos veces seguidas, y sin `--reset` avisa que ya están.
- Con una dirección que no es local, se niega antes de mandar nada.
- `README.md` dice cómo levantar la API en local, con qué usuario entrar y cómo cargar los datos. La clave local va en `.dev.vars`, que no se sube.

## Necesita

- El repo `taekwondo-tournament-manager`, solo para leer. Toca `scripts/`: lleva la etiqueta `cambia-reglas`, con el pedido de Pacha de arriba como su sí.
