# 05. Podios

Operación: `list_tournament_podiums`

## Lograr

El podio de cada categoría, calculado al pedirlo.

- Crear: `src/category_name.ts`. El nombre completo de una categoría. Lo va a usar el inicio del torneo.
- Crear: `src/medals.ts`. Oro, plata, bronce y `without_fight` de cada categoría. Lo va a usar el ranking.

## Leer

- Leer: `rules/medals.md`
- Leer: `rules/data.md`
- Leer: `rules/access.md`
- Leer: `src/schema.sql`
- Leer: `src/access.ts`
- Leer: `src/stored_values.ts`

Y `npm run contract -- list_tournament_podiums`.

## Listo cuando

- `npm run cases -- list_tournament_podiums` pasa.
- `npm run judge -- list_tournament_podiums` pasa.
- El torneo se lee con una cantidad fija de consultas, sin una por categoría.

## Necesita

La tarea 01.
