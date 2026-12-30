# 74. Armar una llave de exhibición

Operación: `create_exhibition_bracket`

## Lograr

Un administrador arma una llave con campeones que no pelearon. Se sortea y sus combates van al final de la cola de un área.

- Crear: `src/brackets.ts`, con guardar una llave sorteada y sus combates. Hoy está dentro de `start_tournament`: que la usen las dos.
- El sorteo es `drawFirstRound`, con nadie descalificado.
- `src/area_queues.ts` ya sabe cuál es el área con menos carga y agregar al final de una cola. La carga es la misma que al borrar un área.
- En `src/validation.ts`, `list` solo admite pedir que no esté vacía: aquí el mínimo es 2, y cambia el texto (newexhibition-21).
- El juez no compara quién pelea con quién, porque es al azar: mira que el sorteo cumpla `rules/draw.md`.

## Leer

- Leer: `rules/exhibition.md`
- Leer: `src/exhibitions.ts`
- Leer: `src/bracket_view.ts`
- Leer: `src/area_queues.ts`
- Leer: `src/draw.ts`
- Leer: `src/operations/start_tournament.ts`

Y `npm run contract -- create_exhibition_bracket`.

## Listo cuando

- `npm run cases -- create_exhibition_bracket list_exhibition_candidates get_live_board create_round_score` pasa.
- `npm run judge -- create_exhibition_bracket start_tournament` pasa.

## Necesita

La tarea 72.
