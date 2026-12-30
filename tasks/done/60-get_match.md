# 60. Ver un combate

Operación: `get_match`

## Lograr

Cualquiera ve un combate con sus rounds. El token se ignora, aunque sea inválido, y no se mira el estado del torneo.

- `src/match_view.ts` ya lo muestra por `id` y `src/match_progress.ts` ya tiene el 404. No repitas ninguno.

## Leer

- Leer: `rules/calls.md`
- Leer: `rules/match_view.md`
- Leer: `src/match_view.ts`
- Leer: `src/match_progress.ts`

Y `npm run contract -- get_match`.

## Listo cuando

- `npm run cases -- get_match` pasa.
- `npm run judge -- get_match` pasa.

## Necesita

Nada: es la primera del grupo 6.
