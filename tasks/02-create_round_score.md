# 02. Cargar un round

Operación: `create_round_score`

## Lograr

La mesa carga los rounds. Cuando alguien junta los que hacen falta, gana, avanza, y se resuelven solos los combates que quedaron sin rival.

- Crear: `src/match_progress.ts`. Avance del ganador y victorias automáticas. Lo van a usar el retiro, deshacerlo y el inicio del torneo.

`test/access_and_validation.test.ts` prueba el acceso y el cuerpo con una operación de mentira, porque esta no existía. Al terminar, borra de ahí lo que ya prueban los casos.

## Leer

- Leer: `rules/match.md`
- Leer: `rules/validation.md`
- Leer: `rules/access.md`
- Leer: `src/schema.sql`
- Leer: `src/access.ts`
- Leer: `src/validation.ts`

Y `npm run contract -- create_round_score`.

## Listo cuando

- `npm run cases -- create_round_score` pasa. Aquí se prueban casi todos los casos de acceso y validación.
- `npm run judge -- create_round_score` pasa.

## Necesita

La tarea 01.
