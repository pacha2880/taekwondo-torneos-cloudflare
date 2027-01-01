# API de torneos de taekwondo

API para organizar un torneo de taekwondo de principio a fin: inscripción, pesaje, sorteo de llaves, combates por área, pantalla en vivo, poomsae, podios y ranking de clubes. Corre en Cloudflare, con todos los datos en un Durable Object con SQLite.

Es una **reescritura desde cero** de [una API en FastAPI](https://github.com/pacha2880/taekwondo-tournament-manager), con una condición: quien la llama no tiene que notar el cambio.

| | |
|---|---|
| Operaciones publicadas | 92 de 92 |
| Comparación con la API anterior | 1.600 torneos grabados, 105.052 pasos, cero diferencias |
| Casos de prueba, cada uno con su regla escrita | 2.293 |
| Dependencias en producción | 1: [Hono](https://hono.dev) |
| En línea | [taekwondo-torneos.pacha2881.workers.dev/docs](https://taekwondo-torneos.pacha2881.workers.dev/docs) |

La comparación es del 30 de diciembre de 2026; el detalle, operación por operación, está en [CONTRACT.md](CONTRACT.md).

**Estado: beta.** Está publicada, pero todavía no reemplazó a la anterior: falta probarla con el [frontend](https://github.com/ArtesanoWeb/taekwondo-tournament-web), con una familia que entre con Google y en un torneo de verdad.

## El problema

Un torneo dura un día y no espera. La mesa carga resultados mientras el público sigue las llaves desde el teléfono, y un error se nota enseguida. Pasarla a Cloudflare traía dos preguntas:

1. **¿Entra en el plan gratis?** Con 600 teléfonos supuestos en un día, el cupo más usado llega al 45,7 %, según el cálculo. Las cuentas están en [QUOTA.md](QUOTA.md).
2. **¿Cómo se sabe que hace lo mismo?** No alcanza con leer el código viejo. Se graba lo que hace y se compara.

## Arquitectura

```mermaid
flowchart LR
  F[Frontend y teléfonos] -->|HTTP y eventos en vivo| W[Worker]
  W --> D[Durable Object]
  D --> S[(SQLite)]
  D -->|errores 500| A[Alertas a Telegram]
```

- **El Worker solo reenvía.** Toda la lógica corre en un único Durable Object, junto a su base: una consulta no sale a la red.
- **Una operación que guarda lo hace en una sola transacción:** lee, comprueba y guarda. Si falla a la mitad, no queda nada a medias.
- **Podios y ranking se guardan ya calculados,** y los borran disparadores de SQL cuando cambia un dato. Así una operación nueva no puede olvidarse de hacerlo.
- **La pantalla en vivo** manda los cambios por Server-Sent Events.
- **Privacidad.** Hay competidores menores de edad: el CI, la fecha de nacimiento, el peso y la estatura nunca salen sin token, tampoco en errores ni registros. Los datos de este repo son inventados.

## Cómo se comprueba que hace lo mismo

1. **Se graba.** Un programa inventa torneos al azar en la API anterior y anota cada pedido, válido o no, su respuesta y lo que quedó en la base.
2. **Se juzga.** El [juez](judge/judge.test.ts) repite cada pedido en la API nueva y compara la respuesta y las filas guardadas. Del sorteo, que es al azar, comprueba que cumpla las reglas.
3. **Se prueban los bordes.** Cada fila de [rules/](rules/) tiene su caso en [cases/](cases/).
4. **Se prueba a las pruebas.** En el piloto se metieron 40 errores a propósito: 11 los vio solo el juez, 3 solo los casos y 3 nadie. Por cada uno que los casos no vieron se agregó uno ([MUTATIONS.md](MUTATIONS.md)).

Cuando la API nueva se aparta de la anterior a propósito, el caso lleva una ★. Los bugs que igual aparecieron están en [BUGS.md](BUGS.md), con el motivo por el que las pruebas no los vieron.

## CI y publicación

Cada cambio va en un PR. [GitHub Actions](.github/workflows/ci.yml) corre los tipos, los casos, las pruebas y una partida del juez de cada clase. Si pasa, une el PR, publica en Cloudflare y llama en producción a cada operación para ver que ninguna dé un error 5xx.

Un guardián rechaza el PR que toca reglas, casos o juez sin una etiqueta: quien escribe el código no puede aflojar la prueba que le molesta. El CI solo une los PR del dueño del repo.

## Hecho con agentes de IA

El código, las pruebas y casi toda la documentación los escribieron agentes de Claude Code. Yo elegí reescribirla en lugar de portarla, puse los límites y las reglas de trabajo, y decidí qué tenía que hacer la API en los casos dudosos; en varios grupos de operaciones dejé que los agentes decidieran y anotaran cada decisión en su PR.

Lo que hizo posible confiar en ese código es lo de arriba: una referencia que no se discute, pruebas que quien implementa no puede cambiar y errores metidos a propósito. De crear el repo a tener las 92 operaciones publicadas pasaron unas 31 horas. El método, con lo que salió mal, está en [PROCESS.md](PROCESS.md).

## Correrla

Hace falta Node 22.19 o más nuevo.

```sh
npm ci
```

Crea un archivo `.dev.vars` con dos valores inventados:

```sh
SECRET_KEY=una-clave-larga-inventada-para-esta-computadora
ADMIN_PASSWORD=una-clave-local
```

```sh
npm run dev
```

La API queda en `http://localhost:8787`, con su documentación en `/docs`. Se entra con el usuario `admin`, con el botón *Authorize* o en `POST /api/v1/auth/login`.

| Comando | Qué hace |
|---|---|
| `npm run seed` | borra la base local y carga cinco torneos inventados, con `npm run dev` abierto |
| `npm run smoke` | lo mismo que el CI |
| `npm run cases -- get_bracket` | los casos de una operación |
| `npm run judge -- get_bracket` | compara una operación con 100 torneos grabados |
| `npm run contract -- get_bracket` | muestra una operación del contrato |

## Dónde está cada cosa

| Carpeta | Qué tiene |
|---|---|
| [src/](src/) | el código; en `src/operations/`, un archivo por operación |
| [rules/](rules/) y [cases/](cases/) | qué tiene que pasar, y la prueba de cada fila |
| [judge/](judge/) | los torneos grabados y quien los compara |
| [contract/](contract/) | las rutas y las formas de los datos |
| [tasks/](tasks/) | lo que falta; lo hecho está en `tasks/done/` |

Licencia [MIT](LICENSE). Para operarla, [OPERATIONS.md](OPERATIONS.md). Para trabajar en ella con un agente, [AGENTS.md](AGENTS.md).
