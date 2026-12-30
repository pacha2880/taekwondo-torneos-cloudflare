# 69. Corregir un resultado

Operación: `create_match_correction`

## Lograr

Un administrador corrige un resultado mal cargado, y el nuevo ganador pasa al combate siguiente.

- `findMatch` ya trae los rounds para ganar, y con el combate siguiente dice si se peleó. `src/match_progress.ts` ya sabe de qué lado va el ganador. Falta que alguien traiga `winner_id`, `win_method` y `finished_at` del combate, y `correction_window_minutes` del torneo.
- Guarda con `liveBoards.saveMatch`, que dice qué llave tocó: si no, cada corrección obliga a leer toda la pantalla en vivo de nuevo. Los casos no lo notan: correct-48 solo mira que no quede vieja.
- El plazo se mide en el instante, no en minutos enteros (correct-10 y correct-11). `src/stored_values.ts` ya suma minutos a una hora guardada.
- Los tres campos se arman con lo que ya tiene `src/validation.ts`: `list`, `object`, `oneOf`, `optional` y `optionalOrNull`.
- Primero todo lo que se comprueba, después lo que se guarda. La bitácora lleva el resultado de antes.

## Leer

- Leer: `rules/corrections.md`
- Leer: `src/match_progress.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/live_boards.ts`
- Leer: `src/operations/forfeit_match.ts`

Y `npm run contract -- create_match_correction`.

## Listo cuando

- `npm run cases -- create_match_correction list_tournament_podiums get_live_board` pasa.
- `npm run judge -- create_match_correction` pasa.
- En `test/quota.test.ts` está medido que, con alguien mirando, corregir un combate lee 300 filas o menos. Lo medido corrige «Correcciones y exhibición» de `QUOTA.md`.

## Necesita

Nada: es la primera del grupo 7.
