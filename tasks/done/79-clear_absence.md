# 79. Quitar la marca de ausente

Operación: `clear_absence`

## Lograr

La mesa quita la marca, y al competidor se le puede cargar puntaje.

- Responde 204 también sin marca (clearabsence-02).
- Guarda con `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/poomsae.md`
- Leer: `src/poomsae.ts`
- Leer: `src/operations/mark_absence.ts`

Y `npm run contract -- clear_absence`.

## Listo cuando

- `npm run cases -- clear_absence mark_absence record_score` pasa.
- `npm run judge -- clear_absence` pasa.

## Necesita

La tarea 78.
