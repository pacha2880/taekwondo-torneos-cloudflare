# 78. Marcar un ausente de poomsae

Operación: `mark_absence`

## Lograr

La mesa marca que un competidor no se presentó o se retiró.

- La inscripción y sus tres primeras respuestas ya las da `src/poomsae.ts`.
- Guarda con `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/poomsae.md`
- Leer: `src/poomsae.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/operations/record_score.ts`

Y `npm run contract -- mark_absence`.

## Listo cuando

- `npm run cases -- mark_absence record_score` pasa.
- `npm run judge -- mark_absence` pasa.

## Necesita

La tarea 77.
