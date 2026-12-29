# Torneos de taekwondo

API de torneos en un Worker de Cloudflare, con todos los datos en un solo Durable Object con SQLite. Reemplaza a una API que ya se usa: quien la llama no tiene que notar el cambio.

## A dónde ir

| Te piden | Ve a |
|---|---|
| «avanza en el proyecto», «sigue», «haz la siguiente tarea» o un bug | [do-task](.claude/skills/do-task/SKILL.md), y no pares hasta que esté publicado |
| cómo va el proyecto | los PR abiertos, `tasks/` (lo que falta) y `tasks/done/` (lo hecho) |
| por qué algo es así, o recordar algo | [MEMORY.md](MEMORY.md) |

## Dónde está cada cosa

| Carpeta | Qué tiene | Quién la cambia |
|---|---|---|
| `src/` | lo que comparten dos o más operaciones; en `src/operations/`, un archivo por operación | quien implementa |
| `test/` | pruebas propias de quien implementa | quien implementa |
| `tasks/` | qué falta, en orden; lo hecho pasa a `tasks/done/` | quien implementa |
| `rules/` | qué tiene que pasar, en tablas numeradas | solo con permiso |
| `cases/` | cada fila de `rules/` como prueba | solo con permiso |
| `judge/` | torneos grabados de la API anterior, para comparar | solo con permiso |
| `contract/` | rutas y formas de los datos | solo con permiso |

Sin la etiqueta `cambia-reglas` en el PR, el CI rechaza un cambio en lo que pide permiso. La pone la sesión, así:

- **Arreglo técnico** en `judge/`, `scripts/` o el CI, que no cambia qué tiene que pasar: sin preguntar. Va en un PR sin nada de `src/`, y prueba que el juez sigue rechazando una respuesta mala.
- **Cambio en `rules/`, `cases/`, `contract/` o `src/schema.sql`:** solo con el sí de Pacha en el chat. Si en su pedido ya dijo qué tiene que pasar, ese es el sí. Si no, pregúntale en una línea.

## Comandos

| Comando | Para qué |
|---|---|
| `npm run contract -- get_bracket` | ver una operación del contrato sin abrir el archivo entero |
| `npm run cases -- get_bracket` | probar los casos de una operación, o uno solo: `-- bracket-03` |
| `npm run judge -- get_bracket` | comparar una operación con 100 torneos grabados; `--all` usa todos |
| `npm run check` | todo lo que corre el CI |

## Cómo se trabaja

- Primero el caso en rojo, después el código. Vale también para los bugs.
- Si una regla, un caso y el juez no dicen lo mismo, o falta una regla, para y pregunta. No elijas ni inventes.
- Del contrato valen las rutas y las formas. Si una descripción suya dice otra cosa que una regla, vale la regla.

## Cómo se escribe el código

- Código, archivos e identificadores en inglés. Textos para el usuario, reglas y commits en español.
- Sin comentarios. Lo que haga falta explicar va en un nombre, en un caso o en `rules/`.
- Un nombre dice qué hace, sin abreviar: `advanceWinner`, no `process`.
- El cambio más chico que cumple la tarea. Nada para después. Sin dependencias nuevas.
- Una regla vive en un solo lugar: antes de escribirla, búscala en `src/`.
- Un error se devuelve o se lanza. Nunca se ignora ni se tapa con un valor por defecto.
- Una operación que guarda hace todo dentro de un solo `storage.transactionSync`: lee, comprueba y guarda.

## Lo que no se rompe

- **Privacidad.** Hay menores. Sin token nunca salen CI, fecha de nacimiento, peso ni estatura, tampoco en registros ni errores. Los datos de prueba son inventados.
- **Contrato.** Una ruta, un campo, un estado o un texto de error publicado no cambia.
- **Secretos.** Ninguno en el repo. Las claves viven en GitHub y en Cloudflare.
