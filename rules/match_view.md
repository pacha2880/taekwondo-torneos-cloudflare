# Ver una llave y sus combates

## Cómo se muestra un combate

`forfeit_match`, `undo_forfeit`, `get_bracket`, `move_match_to_area`, `get_area_queue`, `reorder_area_queue` y las operaciones de `rules/calls.md`, `rules/corrections.md`, `rules/exhibition.md`, `rules/athlete_matches.md`, `rules/live.md` y `rules/awards.md` muestran el combate con esta forma:

- `round_scores`: los rounds por `round_number`.
- `in_combat`: `PENDING` con al menos un round.
- `phase`: nulo si el combate terminó; si no, lo guardado.
- Los nombres del rojo, del azul y del ganador, nulos si no hay atleta.
- `athlete_red_disqualified` y `athlete_blue_disqualified`: si la inscripción de ese atleta **en esa categoría** está `DISQUALIFIED` o `NO_SHOW`. En exhibición, siempre `false`.
- `result_recorded_by` y `recorded_by` nunca se muestran.

## Ver una llave: `get_bracket`

| Caso | Situación | Resultado |
|---|---|---|
| bracket-01 | La categoría no existe | 404 `Categoría no encontrada` |
| bracket-02 | Todavía no tiene llave | 404 `Esta categoría todavía no tiene una llave` |
| bracket-03 | Con llave | 200, con los combates por id y sus rounds en orden |
| bracket-04 | Un atleta descalificado en esta categoría y otro descalificado en otra | solo el primero sale descalificado |
| bracket-05 | Un combate terminó con fracciones de segundo | `finished_at` con seis decimales |
| bracket-06 | Solo el rojo pasó la inspección | `red_inspected` `true` y `blue_inspected` `false` |
| bracket-07 | Solo el azul pasó la inspección | al revés |
