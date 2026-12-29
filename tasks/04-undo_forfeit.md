# 04. Deshacer un retiro

Operación: `undo_forfeit`

## Lograr

La mesa corrige un retiro cargado por error, siempre que el combate siguiente no haya empezado.

## Leer

- Leer: `rules/match.md`
- Leer: `rules/match_view.md`
- Leer: `src/match_progress.ts`
- Leer: `src/match_view.ts`
- Leer: `src/operations/forfeit_match.ts`

Y `npm run contract -- undo_forfeit`.

## Listo cuando

- `npm run cases -- undo_forfeit` pasa.
- `npm run judge -- undo_forfeit forfeit_match create_round_score` pasa.

## Necesita

La tarea 03.
