# 76. Preparar el siguiente grupo de operaciones

## Lograr

Dejar listo el primer grupo de `GROUPS.md` que esté «sin preparar», para que otras sesiones escriban sus operaciones igual que las del piloto. Un solo grupo por sesión.

Esta tarea no escribe nada en `src/`: quien define las reglas no es quien las implementa. Sí cambia `rules/`, `cases/` y `judge/`, y son reglas nuevas enteras: `AGENTS.md` dice cómo se deciden.

1. **Choques.** Si el grupo está en «Lo que puede chocar con Cloudflare», resuélvelo primero. Si la salida cambia algo que nota quien usa la API, para y pregunta.
2. **Reglas.** Lee en la API anterior las operaciones del grupo y escribe sus tablas en `rules/`, sin nombrar su código. Una fila por situación, con sus vecinas: justo antes, justo después, vacío, repetido, sin permiso.
3. **Casos.** Un caso por fila en `cases/`. Córrelos contra la API anterior con su script `check_cases.py`. Si uno no coincide, el equivocado es el caso. Los que llevan ★ en `rules/` no coinciden a propósito.
4. **Vacíos.** Lo que nadie decidió va al final de `rules/gaps.md`, con lo de hoy y una propuesta.
5. **Partidas.** En el script `record_games.py` de la API anterior, agrega una clase como `ExhibitionGameRecorder` con las operaciones del grupo, graba torneos nuevos y súmalos a `judge/games/`. Ese cambio va en un PR a la rama `dev` de aquel repo.
6. **Ensayo.** En una copia fuera del repo, escribe las operaciones, mira pasar los casos y el juez, y mete errores a propósito. Lo que nadie detecta es un caso que falta. Prueba también una copia sin error, que tiene que pasar, y mide cuántas filas lee cada operación que se use el día del torneo, con alguien mirando la pantalla en vivo: si un cambio no dice qué llave tocó, se lee todo de nuevo (`QUOTA.md`). Esa copia no se sube.
7. **Tareas.** Una en `tasks/` por operación, que se pueda hacer desde la nube solo con este repo: sin la API anterior, sin sesión de Cloudflare y con los datos de sus páginas ya escritos aquí. «Necesita» nombra solo lo que hace falta de verdad. Van con el formato de las del piloto y en el orden en que se necesitan. La última es otra vez esta, para el grupo que sigue.
8. **Estado.** En `GROUPS.md`, el grupo pasa a «preparado».

La API anterior está en https://github.com/pacha2880/taekwondo-tournament-manager, rama `dev`. Clónala fuera de este repo. Sus tres scripts están en la carpeta `scripts/games` de ese repo, con un README que dice cómo se usan. Comprueba que las partidas que ya existen se vuelvan a grabar idénticas.

## Leer

- Leer: `GROUPS.md`
- Leer: `cases/scene.ts`
- Leer: `rules/categories.md`
- Leer: `tasks/done/03-forfeit_match.md`

`rules/categories.md` y la tarea 03 son el modelo de cómo queda una regla y una tarea.

## Listo cuando

- Todos los casos nuevos coinciden con la API anterior, salvo los ★, y cada operación del grupo tiene los suyos.
- `npm run cases -- <operación>` sale en rojo en cada caso nuevo, porque todavía no hay código.
- `npm run judge -- <operación>` juega al menos 50 partidas que usan esa operación.
- `npm run check` pasa.
- La descripción del PR dice, en una lista corta, en «Decidido sin Pacha», cada regla que se decidió, lo que pasa hoy y por qué se eligió.

## Necesita

- Las tareas 69 a 75, y ningún cupo de `QUOTA.md` sobre el 50 %. Si no se cumple, para: primero se decide si se sigue.
- No es para una rutina: además de los dos repos, los choques pueden pedir una prueba en Cloudflare. Una sesión que pueda leer y escribir los dos repos. Si solo tiene este, para y pide el otro.
