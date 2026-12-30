# 86. Ver el acta de una categoría

Operación: `get_scoresheet`

## Lograr

La mesa ve los datos para imprimir el acta: el torneo, los combates y el lugar de cada uno.

- La pueden ver dos roles, además de `ADMIN`: `requireRole` hoy acepta uno solo.
- Los combates llevan los campos de la cola, con la hora estimada, y pueden estar en varias áreas. La pantalla en vivo ya tiene todo eso en memoria: `liveBoards.find`.
- También salen los pases directos (scoresheet-18), que `showMatchesOf` deja afuera.

## Leer

- Leer: `rules/awards.md`
- Leer: `src/access.ts`
- Leer: `src/awards.ts`
- Leer: `src/live_boards.ts`
- Leer: `src/operations/list_club_matches.ts`

Y `npm run contract -- get_scoresheet`.

## Listo cuando

- `npm run cases -- get_scoresheet list_awards list_club_matches get_live_board` pasa.
- `npm run judge -- get_scoresheet list_club_matches` pasa.

## Necesita

La tarea 83.
