# 19. Ver los torneos

Operación: `list_tournaments`

## Lograr

La lista de torneos, del más reciente al más antiguo. Quien no es `ADMIN` no ve los que están en preparación.

## Leer

- Leer: `rules/tournament.md`
- Leer: `src/access.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/get_tournament.ts`

Y `npm run contract -- list_tournaments`.

## Listo cuando

- `npm run cases -- list_tournaments` pasa.
- `npm run judge -- list_tournaments` pasa.
- Se lee con una sola consulta.

## Necesita

La tarea 18.
