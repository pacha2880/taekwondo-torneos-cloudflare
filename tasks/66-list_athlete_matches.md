# 66. Los combates de un atleta

Operación: `list_athlete_matches`

## Lograr

Un atleta, o su familia, ve sus combates con área, número, hora estimada y resultado.

- Salen de `src/live_boards.ts`, que ya tiene todos los combates del torneo en memoria, también los que no tienen área. No hagas otra consulta de combates: es pública y la van a pedir muchos teléfonos.
- El orden y qué combates entran van en un solo lugar, y con el número repetido no es el de la foto (mymatch-27): la tarea 67 usa lo mismo con otro filtro. Un combate guarda los clubes de sus dos atletas.
- El 404 del torneo va antes que el del atleta.

## Leer

- Leer: `rules/athlete_matches.md`
- Leer: `src/live_boards.ts`
- Leer: `src/athletes.ts`
- Leer: `src/live_access.ts`

Y `npm run contract -- list_athlete_matches`.

## Listo cuando

- `npm run cases -- list_athlete_matches` pasa.
- `npm run judge -- list_athlete_matches` pasa.
- En `test/quota.test.ts` está medido que, con la foto en memoria, lee 5 filas o menos. Lo medido corrige «Pantalla en vivo» de `QUOTA.md`.

## Necesita

La tarea 64.
