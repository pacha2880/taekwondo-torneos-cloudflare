# 85. Desmarcar un premio

Operación: `unmark_award_delivered`

## Lograr

La mesa de premiación deshace una entrega mal marcada.

- No pide que tenga lugar (undeliver-03).
- Guarda con `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/awards.md`
- Leer: `src/awards.ts`
- Leer: `src/operations/mark_award_delivered.ts`

Y `npm run contract -- unmark_award_delivered`.

## Listo cuando

- `npm run cases -- unmark_award_delivered mark_award_delivered` pasa.
- `npm run judge -- unmark_award_delivered` pasa.

## Necesita

La tarea 84.
