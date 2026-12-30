# 71. Quién puede pelear una exhibición

Operación: `list_exhibition_candidates`

## Lograr

Un administrador ve los campeones que ganaron sin pelear.

- Crear: `src/exhibitions.ts`, con los candidatos de un torneo. Los va a usar armar una llave.
- `findMedals` ya dice quién ganó sin pelear. No repitas esa regla.
- El 409 de `src/published_results.ts` ya existe, pero aquí también vale en preparación y quien pide es un `ADMIN`: que salga de un solo lugar (candidate-10).

## Leer

- Leer: `rules/exhibition.md`
- Leer: `src/medals.ts`
- Leer: `src/published_results.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/list_tournament_podiums.ts`

Y `npm run contract -- list_exhibition_candidates`.

## Listo cuando

- `npm run cases -- list_exhibition_candidates list_tournament_podiums get_tournament_ranking` pasa.
- `npm run judge -- list_exhibition_candidates list_tournament_podiums` pasa.

## Necesita

Nada: se puede hacer antes que las 69 y 70.
