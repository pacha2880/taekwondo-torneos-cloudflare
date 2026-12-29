# 06. Ranking de clubes

Operación: `get_tournament_ranking`

## Lograr

Los puntos de cada club, a partir de las mismas medallas que muestra el podio.

## Leer

- Leer: `rules/medals.md`
- Leer: `rules/data.md`
- Leer: `src/medals.ts`
- Leer: `src/operations/list_tournament_podiums.ts`

Y `npm run contract -- get_tournament_ranking`.

## Listo cuando

- `npm run cases -- get_tournament_ranking` pasa.
- `npm run judge -- get_tournament_ranking list_tournament_podiums` pasa.
- Las medallas se calculan en un solo lugar.

## Necesita

La tarea 05.
