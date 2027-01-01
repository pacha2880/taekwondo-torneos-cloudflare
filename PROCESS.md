# Cómo se hizo esta migración, y cómo repetirla

Para un agente que tenga que reescribir otro sistema desde cero sin que quien lo usa note el cambio. Aquí está el método, lo que pasó de verdad y lo que haríamos distinto. Las reglas de trabajo vigentes no se copian: están en `AGENTS.md` y en la skill [do-task](.claude/skills/do-task/SKILL.md).

## La idea en cinco líneas

1. **El sistema viejo corriendo es el juez.** Se graba qué responde y qué guarda, y el código nuevo tiene que hacer lo mismo.
2. **Quien define qué tiene que pasar no es quien lo implementa.** Una sesión escribe reglas y pruebas; otra escribe el código sin ver el código viejo.
3. **Todo lo necesario vive en el repo.** Una sesión nueva, sin chat ni memoria, sigue con «avanza en el proyecto».
4. **Una operación, una tarea, una rama, un PR.** El CI prueba, une y publica solo.
5. **Primero un piloto chico con un criterio para seguir o parar.** Recién después se automatiza.

## Qué se logró

Medido el 2026-12-30. El detalle está en [CONTRACT.md](CONTRACT.md).

| Qué | Cuánto |
|---|---|
| De crear el repo a tener las 92 operaciones publicadas | unas 31 horas: del 29-dic a las 12:13 al 30-dic a las 19:01, hora de La Paz |
| Comparación con la API anterior | 1.600 torneos grabados, 105.094 pasos, cero diferencias |
| Casos escritos al medirlo | 2.229 |
| PR unidos | 163, hasta el 164 |
| Bugs encontrados después de escribir, todos con su causa | 28, en [BUGS.md](BUGS.md) |
| Cupo gratis más usado en un día de torneo | 44,1 % de las filas leídas, calculado |

No está probado con el frontend real, ni con una familia que entre con Google, ni con un correo de verdad.

## Las piezas

| Pieza | Para qué | Dónde |
|---|---|---|
| Contrato | rutas y formas, tomadas de la API anterior | `contract/` |
| Reglas | qué tiene que pasar, una fila numerada por situación | `rules/` |
| Casos | cada fila convertida en prueba | `cases/` |
| Juez | repite los torneos grabados y compara la respuesta y la base | `judge/` |
| Grabador | inventa torneos al azar en la API anterior y los graba | `record_games.py`, en la carpeta `scripts/games` de `taekwondo-tournament-manager`, rama `dev` |
| Comparador de casos | corre los casos contra la API anterior | `check_cases.py`, en la misma carpeta |
| Tareas | qué hacer, qué leer, cuándo está listo y qué necesita antes | `tasks/` |
| Guardián | rechaza un PR que toca reglas, casos o juez sin la etiqueta `cambia-reglas` | `scripts/protected.mjs` |
| Revisor | un agente aparte que lee el cambio antes del PR | [revisor](.claude/agents/revisor.md) |
| Vacíos | lo que nadie había decidido: qué pasa hoy y qué se propone | [rules/gaps.md](rules/gaps.md) |

**Por qué casos y juez a la vez.** En el piloto se metieron 40 errores a propósito: 11 los vio solo el juez, 3 solo los casos y 3 nadie. Los casos prueban bordes; el juez, combinaciones que a nadie se le ocurren. El detalle está en [MUTATIONS.md](MUTATIONS.md).

## Qué pasó, en orden

Horas de La Paz.

| Cuándo | Qué | Qué se aprendió |
|---|---|---|
| 29-dic, 10:00 | Pacha pide dejar Render, usar Cloudflare gratis y evaluar escribir todo desde cero. Elige «Desde cero, con juez», con un piloto de 7 operaciones | Antes de elegir se compararon las opciones y se calculó si entraba en el plan gratis |
| 29-dic, 13:12 | PR 1: contrato, 154 casos, 1.000 torneos grabados, las tareas y la primera operación, hecha por un agente que solo tenía este repo | Si ese agente puede, el repo alcanza |
| 29-dic, 16:05 | PR 5: la memoria pasa al repo | Se probó en frío con un agente sin contexto: encontró contradicciones y huecos |
| 29-dic, 17:00 | PR 9 y 10: dos rutinas en la nube, en dos cuentas, cruzadas cada media hora | Hizo falta un permiso escrito para decidir sin preguntar |
| 29-dic, 19:44 | Termina el piloto: cero diferencias, 40 errores a propósito y cupos medidos | Las filas leídas pasaban el cupo: se guardan ya calculados los podios y el ranking (PR 21) |
| 30-dic, 00:59 | Grupo 1 preparado, con el sí de Pacha a sus reglas | Las dudas de Cloudflare se miden con un Worker temporal, no se suponen |
| 30-dic, 01:20 | Pacha permite unir y decidir reglas sin esperarlo | El control pasa a la lista «Decidido sin Pacha» de cada PR |
| 30-dic, 02:22 a 17:43 | Se preparan los grupos 2 a 10. Las operaciones se publican a medida que hay tareas | Un grupo preparado se escribe rápido: preparar es lo que más cuesta |
| 30-dic, 12:22 | PR 108: el CI gasta la mitad | Con muchos PR al día, el CI consume su plan gratis |
| 30-dic, 19:01 | Operación 92 de 92 | |
| 30-dic, 19:27 | PR 159: se vuelve a comparar todo y se escribe qué falta para el cambio | Aparece lo que el contrato no nombraba |

## Cómo repetirlo

### 1. Decidir si conviene

- Hace falta poder **correr el sistema viejo** y hacerle cualquier pedido con datos inventados. Sin eso no hay juez.
- Escribe qué no puede cambiar (rutas, campos, textos de error) y qué límite tiene el lugar nuevo.
- Compara al menos: desde cero con juez, portar función por función, y no migrar.

### 2. Armar la base, en un solo PR

1. Copia el contrato del sistema viejo.
2. **Haz la lista de lo que el contrato no dice**: CORS, `/health`, documentación, barra al final, métodos no aceptados, tamaño máximo, tareas de fondo, correos, alertas y datos iniciales. Aquí no se hizo al principio, y casi todo eso apareció tarde.
3. Escribe el grabador: torneos al azar, con semilla fija, con pedidos válidos y también rechazados. Guarda el estado inicial, cada pedido, su respuesta y las filas que cambiaron.
4. Escribe el juez. Congela la hora. Lo que es al azar, como un sorteo, no se compara: se comprueba que cumpla sus reglas.
5. Escribe reglas y casos solo para el piloto. Corre los casos **contra el sistema viejo**: si uno no coincide, el equivocado es el caso.
6. Arma el CI completo, con guardián, unión y publicación automáticas, antes de la segunda operación.
7. Haz que un agente sin contexto escriba la primera operación. Lo que pregunte o malinterprete es un hueco del repo.

Modelos: `tasks/done/01-get_bracket.md`, `rules/match.md`, `cases/match.ts` y `judge/judge.test.ts`.

### 3. Piloto, con criterio para seguir

Elige pocas operaciones, pero las más difíciles: aquí fueron 7, con avance de llaves, sorteo y ranking. Al terminar:

1. Compara con todas las grabaciones (`tasks/done/08-close_pilot.md`).
2. Mete 40 errores a propósito, y agrega un caso por cada uno que los casos no vean (`tasks/done/09-break_on_purpose.md`).
3. Mide los límites con un día real (`tasks/done/10-measure_quota.md`).

Se sigue solo con **cero diferencias y ningún cupo sobre el 50 %**.

### 4. El resto, por grupos

Ordena las operaciones en grupos (aquí, de 3 a 13), donde cada uno usa lo de los anteriores. Aquí están en [GROUPS.md](GROUPS.md). Cada grupo tiene dos momentos:

1. **Preparar**, una sesión con los dos repos y sin tocar `src/`: resuelve choques con la plataforma, escribe reglas, casos, partidas y tareas, y **ensaya** en una copia que no se sube. En el ensayo escribe las operaciones y mete errores a propósito. El modelo más completo es `tasks/done/91-prepare_group.md`.
2. **Implementar**, una sesión por operación y solo con este repo: caso en rojo, código, casos y juez en verde, 3 errores a propósito, revisor, PR.

La última tarea de cada grupo es preparar el siguiente: así la cadena no se corta.

### 5. Automatizar, cuando el piloto ya salió bien

Los prompts completos que se usaron están en [process/routine_prompts.md](process/routine_prompts.md).

- **Reparto:** cada sesión aparta su tarea empujando la rama `claude/tarea-NN`. Si GitHub rechaza el envío, otra llegó antes. Con 60 minutos sin commits, se puede retomar.
- **Decidir sin preguntar:** escribe en el repo quién gana cuando dos fuentes no coinciden. Sin eso, una rutina se traba o inventa.
- **Atasco:** a los tres intentos, PR en borrador con la diferencia exacta. A la tercera sesión, pregunta a la persona.
- **Sin tareas:** la rutina busca bugs que contradigan una regla escrita, y puede terminar sin encontrar ninguno.
- **Antes de confiar:** prueba desde la nube que cada cuenta puede leer, escribir y borrar una rama en cada repo.
- **Apagar:** al terminar, desactiva la rutina. Un cron con día y mes, como `30 12 *`, vuelve a correr al año siguiente.

### 6. Cerrar

Vuelve a comparar todo junto, graba partidas nuevas que nadie haya usado y escribe qué falta para el cambio, como en `CONTRACT.md`. Después, el frontend real contra la API nueva.

## Lo que haríamos distinto

- **Listar al principio lo que no está en el contrato.** CORS, `/health`, el tope de tamaño, la barra al final y `/docs` se encontraron el último día.
- **Probar el frontend apenas termine el piloto.** Con 92 operaciones listas, todavía nadie lo conectó.
- **Desconfiar de lo que las pruebas comparten.** Casos y partidas usan nombres en español, cuerpos enteros y fechas de este siglo. Casi todos los bugs estaban afuera de eso: letras raras, pedidos cortados, una fecha de 2926. Mandar los mismos valores raros a los dos sistemas los encontró rápido.
- **Preparar los datos de prueba con el piloto.** Sin ellos no se puede mirar la API a mano. Quedaron para la tarea 108.
- **Leer «Decidido sin Pacha» mientras se avanza.** Si una regla está mal, el código y sus casos salen mal en verde: ninguna prueba lo ve.
- **Contar el cupo de las cuentas de Claude.** La última corrida de la 2883 falló por su límite de uso. Dos cuentas ayudaron a no parar.

## Lo que funcionó y hay que conservar

- El guardián: quien implementa no puede aflojar la prueba que le molesta.
- Tareas que dicen qué leer, con un tope de 32.000 bytes que vigila `scripts/docs.mjs`.
- Comprobar que una prueba falla antes de creerle cuando pasa.
- Copiar el sistema viejo por defecto y marcar con ★ cada diferencia elegida.
- Anotar en cada bug **por qué las pruebas no lo vieron**.
- Medir en la plataforma real lo que la documentación no deja claro, y guardar el número con su fecha.
