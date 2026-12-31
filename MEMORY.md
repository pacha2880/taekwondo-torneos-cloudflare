# Memoria del proyecto

Lo que una sesión nueva necesita saber y no se ve en el código, en `tasks/` ni en git. Aquí no va qué sigue ni una regla del torneo: eso vive en `tasks/` y en `rules/`.

**Cómo se cuida.** Una línea por dato, con su fecha y su porqué. Si algo cambió, corrige su línea; no agregues otra al lado. Si ya no sirve, bórrala. El cambio va en el mismo PR de la tarea.

## Cómo quiere trabajar Pacha

- Que Claude resuelva solo. No se le pide un clic, un comando ni una etiqueta que la sesión pueda hacer (2026-12-29).
- Un PR terminado y comprobado se une sin preguntarle, aquí y en `dev` de la API anterior. Tampoco esperan las reglas nuevas de un grupo: las decide la sesión y las anota en el PR, en «Decidido sin Pacha». En `main` de la API anterior no se une: es publicar (2026-12-30).
- Que baste con «haz la siguiente tarea» o «avanza en el proyecto». Lo que haga falta para eso vive en el repo, no en el chat ni en la memoria de una computadora (2026-12-29).
- Respuestas cortas y en español, con lo que ya funciona y lo que sigue.

## Decisiones

| Fecha | Decisión | Por qué |
|---|---|---|
| 2026-12-29 | La sesión pone la etiqueta `cambia-reglas`, dentro de los límites de `AGENTS.md` | Pacha no quiere ser quien destraba cada PR |
| 2026-12-29 | El repo sigue el método ICM: `AGENTS.md` dirige, cada tarea dice qué leer y cómo se comprueba, y el estado son los archivos que existen. Para cambiar la estructura se usa la skill `icm-architect` (está en el repo `capai-cerebro`) | Cualquier sesión, de cualquier IA, sigue sin contexto |
| 2026-12-29 | Se publica en la cuenta de Cloudflare pacha2881, en https://taekwondo-torneos.pacha2881.workers.dev | Es la suya; el token no llega a otras cuentas |
| 2026-12-29 | La ruta nueva la comprueba en producción el CI (`scripts/published.mjs`), no la sesión | Pacha no quiere dar aprobaciones, y la red de una sesión puede no llegar a producción |
| 2026-12-30 | El CI prueba en un solo trabajo, y en `main` no repite las pruebas si el código es idéntico al que pasó en el PR: el PR le manda su huella (`checked_code`). Si `main` avanzó mientras tanto, la huella no coincide y se prueba de nuevo | GitHub cobra cada trabajo redondeado al minuto, y el plan gratis da 12 dólares al mes para toda la cuenta. De 102 PR unidos, 71 se probaron dos veces iguales |
| 2026-12-30 | El CI prueba en `ubuntu-24.04-arm` y une en `ubuntu-slim` | Cuestan menos por minuto que `ubuntu-latest`. Además sus dos núcleos rinden como dos: `npm run check` tardó 120 s, contra 199 s en `ubuntu-latest`, donde repartir el juez no ahorra nada |
| 2026-12-29 | El juez reinicia los ids en cada partida y salta los que la grabación usó y borró | Sin eso falla cualquier operación que crea filas |
| 2026-12-29 | Podios y ranking se guardan ya calculados y los borran disparadores SQL, no las operaciones | Sin eso se pasaba el cupo gratis de filas leídas (`QUOTA.md`). Con disparadores, una operación nueva no puede olvidarse de borrarlos. Si una operación nueva hace que dependan de otro dato, se agrega su disparador y su prueba |
| 2026-12-30 | Las tres rutinas en la nube, una de la cuenta de Claude 2881 y dos de la 2883, están apagadas. Hicieron las tareas y prepararon los grupos; sus prompts están en `process/routine_prompts.md`. Se ven en https://claude.ai/code/routines, cada una en su cuenta | Pacha lo pidió al terminar las 92 operaciones: su horario volvía a correr en un año. Las tareas que quedan se piden en una sesión |
| 2026-12-29 | Las contraseñas se guardan con scrypt y se calculan dentro del Durable Object, nunca en el Worker | Es lo único seguro que entra en el plan gratis; la medición está en `GROUPS.md` |
| 2026-12-30 | Las reglas del grupo 1 se apartan de la API anterior en lo que lista `rules/team.md`, con ★ en cada caso | Pacha dijo que sí; ninguna partida pasa por ahí |
| 2026-12-30 | Las reglas del grupo 2 se decidieron sin esperar su respuesta. Se apartan de la API anterior en lo que lista `rules/dates_and_numbers.md`, con ★ en cada caso | Pacha lo pidió así en su rutina; el PR lista cada decisión |
| 2026-12-30 | Las reglas del grupo 3 también se decidieron sin esperar su respuesta. Solo se aparta de la API anterior un texto con medio emoji, que daba un error 500: `rules/clubs.md` y `rules/athletes.md`, con ★ | Su permiso vale para todos los grupos |
| 2026-12-30 | Las reglas de los grupos 4 y 8 copian lo que hace la API anterior, sin ningún ★: `rules/registrations.md`, `rules/weigh_in.md`, `rules/poomsae.md` y `rules/awards.md`. Lo discutible está en `rules/gaps.md` | No apareció ningún error que corregir |
| 2026-12-30 | Las reglas de los grupos 5, 7 y 10 copian lo que hace la API anterior, salvo un texto con medio emoji, que daba un error 500: `rules/areas.md`, `rules/exhibition.md` y `rules/my_athletes.md`, con ★. Lo discutible está en `rules/gaps.md` | Es el mismo arreglo que en los clubes y los atletas |
| 2026-12-30 | Las reglas del grupo 6 copian lo que hace la API anterior, salvo tres detalles de la pantalla en vivo que eran errores: `rules/live.md`, con ★. Lo discutible está en `rules/gaps.md` | Un estado viejo después de la fecha límite, una conexión que podía quedar muda y un error repetido |
| 2026-12-30 | Las reglas del grupo 9 copian lo que hace la API anterior, salvo lo que lista el final de `rules/outbox.md`, con ★. Lo discutible está en `rules/gaps.md` | Un tope de Cloudflare y errores que perdían un correo o no dejaban arrancar el servidor. Los arma y envía la alarma del Durable Object, en la tarea de `retry_outbox`: el porqué está en `GROUPS.md` |
| 2026-12-30 | Las claves de Google se guardan con `storage.kv`, sin una tabla | No cambia la base publicada, y sobreviven cuando el objeto se duerme. El porqué está en `GROUPS.md` |
| 2026-12-30 | La pantalla en vivo guarda los combates en la memoria del objeto, y `total_changes()` de SQLite dice si algo cambió | No gasta filas, y una operación nueva no puede olvidarse de avisar: si no dice qué llave tocó, se lee todo de nuevo. En `src/live_boards.ts`, `saveMatch` dice cuál y `saveWhatIsNotShown` dice que el cambio no se ve |
| 2026-12-30 | Las alertas salen por `pacha-hub`, sin una tabla propia, y son una tarea aparte antes del grupo 5 | Pacha lo aprobó: así avisan mientras se hacen los demás grupos. El porqué de cada parte está en `GROUPS.md` |

## Tropiezos ya resueltos

- Recién publicado, el Worker puede responder unos segundos con la versión anterior. Si algo sale raro, repite el pedido antes de buscar un error (2026-12-29).
- Casi siempre la versión nueva responde en menos de 15 segundos, pero una vez pasó los 29 y el CI de `main` quedó en rojo con un 501 en la operación nueva, aunque se había publicado bien. Por eso `scripts/published.mjs` pregunta hasta 3 minutos antes de rendirse (2026-12-30).
- El juez con `--all` es largo en un solo proceso: va en cuatro partes a la vez, `npm run judge -- <operación> --all --part=1/4` hasta `4/4`. Cada parte juega partidas distintas de todas las clases, y ninguna queda afuera (2026-12-30).
- Los errores a propósito se prueban a la vez en copias del commit (`git archive HEAD`, con `node_modules` enlazado por `cp -al`): seis tardan unos 8 segundos y no tocan `src/` (2026-12-29).
- `src/database.ts` aplica cada archivo `.sql` una sola vez, si falta su tabla. Cambiar una tabla o un disparador que ya existe no llega solo a producción: hay que escribir ese cambio aparte, y las pruebas no avisan porque parten de una base nueva (2026-12-29).
- Una operación que además de guardar pone la alarma usa `saveAndScheduleRound`, con `storage.transaction`: `transactionSync` no puede esperar, y lo que se hace después de ella ya no se deshace si falla (2026-12-30).
- La base de producción está vacía: allí se comprueba que la ruta responda, no un torneo entero (2026-12-29).
- La red de la sesión en la nube no abre `developers.cloudflare.com`. La búsqueda web limitada a ese dominio sí trae las cifras (2026-12-29).
- Las partidas `account-…` son del grupo 10 y las graba la API anterior con `--kind account`; `family:ana` es una familia, e `id_token` lo que cambia de su token. Google es `judge/google_keys.ts`: firma y sirve claves inventadas al momento, y apaga el reloj de `AbortSignal.timeout` cuando contesta, porque el objeto no se duerme mientras corre. Las partidas `closing-…` son del grupo 9 y las graba la API anterior con `--kind closing`; un paso con `wake` es una vuelta de los correos, y se juzga con `retry_outbox`. Las `award-…` son del grupo 8 y las graba la API anterior con `--kind award`. Las `exhibition-…` son del grupo 7 y las graba la API anterior con `--kind exhibition`. Las `live-…` son del grupo 6 y las graba la API anterior con `--kind live`. Las `area-…` son del grupo 5 y las graba la API anterior con `--kind area`. Las `registration-…` son del grupo 4 y las graba la API anterior con `--kind registration`. Las `people-…` son del grupo 3 y las graba la API anterior con `--kind people`. Las `structure-…` son del grupo 2 y las graba la API anterior con `--kind structure`. Las `team-…` son del grupo 1 y las graba la API anterior con `--kind team`. `npm run judge` salta las que no usan la operación pedida. Las `team-…` son las más lentas, porque cada contraseña se calcula de verdad (2026-12-29).
- **Corrida completa.** El CI corre solo `npm run smoke`: los casos, las pruebas y 11 partidas del juez, una de cada clase, que pasan por las mismas 91 operaciones que todas. Pacha lo pidió porque esperar el juez entero hacía lento cada PR, y casi todo ya está comparado. `npm run check` juega 100 de cada clase, partido en cuatro, y tarda unos 8 minutos en la computadora de Pacha: se corre ahí cuando él lo pida, y siempre antes de entregar, antes de un torneo y al cambiar una dependencia. Si falla, es un bug que el CI no vio. Última vez: PR #167, todo en verde; al correrla, cambia esta fecha (2026-12-30).
- En una partida `live-…`, `events` es lo que recibe el stream abierto tras ese paso. Cuando un paso no se juzga, el juez escribe directo en la base y después pide `/health`: por eso mirar si algo cambió va después de todo pedido. En los casos, `watched` dice qué llega y cuándo, con el reloj adelantado (2026-12-30).
- En los casos y en el juez la alarma no suena sola: `judge/alarm.ts` guarda la hora y la hace sonar cuando toca. Sin eso, una fecha límite de noviembre sonaría enseguida, porque Cloudflare mira el reloj de verdad y las pruebas tienen el suyo (2026-12-30).
- En los casos y en las partidas una contraseña guardada se escribe `clave:<contraseña>`. El juez la cambia por un scrypt barato al cargarla y exige el de `rules/data.md` en lo que guarda una operación (2026-12-29).

## Diferencias conocidas que se dejaron así

- En un 422, un número que JavaScript no guarda exacto vuelve redondeado en `input`: `12345678901234567890` sale `12345678901234567000`. El error y su texto están bien. Se probó arreglarlo con `JSON.rawJSON` y se descartó: el lector pasa a rechazar un JSON válido con miles de niveles y complica el validador de todas las operaciones (2026-12-30).
- En `update_team_user`, los errores `extra_forbidden` de campos cuyo nombre es un número, como `"2"`, salen primero y de menor a mayor, no en el orden en que llegaron como pide validation-47. JavaScript ordena así las claves de un objeto. Los errores son los mismos; para respetar el orden habría que leer el JSON a mano en todas las operaciones (2026-12-30).
- Los espacios que se quitan de los costados son los de Unicode. La API anterior además quita U+001C a U+001F, que son caracteres de control, pero solo en el CI, en `q`, al buscar parecidos y en los nombres de la estructura; en los demás textos y números, no (2026-12-30).
