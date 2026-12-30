# 80. Corregir un puntaje de poomsae

Operación: `create_poomsae_score_correction`

## Lograr

Un administrador cambia un puntaje mal cargado, o lo borra, y queda anotado.

- El plazo se mide en el instante, no en minutos enteros (scorecorrect-13). `create_match_correction` ya lo hace así con un combate: si la comparación se repite, sácala a un solo lugar.
- `score` nulo se acepta, pero no puede faltar (scorecorrect-20). `src/validation.ts` ya tiene `orNull`.
- `recorded_by` y `recorded_at` no cambian.
- Guarda con `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/poomsae.md`
- Leer: `src/poomsae.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/operations/record_score.ts`
- Leer: `src/operations/create_match_correction.ts`

Y `npm run contract -- create_poomsae_score_correction`.

## Listo cuando

- `npm run cases -- create_poomsae_score_correction record_score list_tournament_podiums create_match_correction get_poomsae_ranking` pasa. Si la 82 falta, scorecorrect-02 queda para ella.
- `npm run judge -- create_poomsae_score_correction` pasa.

## Necesita

La tarea 77.
