# 07. Iniciar un torneo

Operación: `start_tournament`

## Lograr

El administrador inicia el torneo: se cierra el pesaje, se sortean las llaves y se reparten los combates en las áreas. Todo junto o nada.

- Crear: `src/draw.ts`. El sorteo, sin tocar la base: recibe inscritos y devuelve la primera ronda.
- Crear: `src/area_queues.ts`. El reparto en áreas y el orden de cada cola.

## Leer

- Leer: `rules/start.md`
- Leer: `rules/draw.md`
- Leer: `rules/match.md`
- Leer: `rules/data.md`
- Leer: `src/schema.sql`
- Leer: `src/match_progress.ts`
- Leer: `src/category_name.ts`

Y `npm run contract -- start_tournament`.

## Listo cuando

- `npm run cases -- start_tournament` pasa. Los del sorteo se repiten, porque es al azar.
- `npm run judge -- start_tournament` pasa. No compara el sorteo con el grabado: comprueba que cumpla las reglas.

## Necesita

Las tareas 02 y 05.
