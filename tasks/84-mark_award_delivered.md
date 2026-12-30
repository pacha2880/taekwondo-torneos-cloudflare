# 84. Marcar un premio entregado

Operación: `mark_award_delivered`

## Lograr

La mesa de premiación marca que un competidor recibió lo suyo.

- Lee solo la categoría de esa inscripción, no el torneo entero: son 300 en el día.
- Repetirlo no cambia nada, aunque ya no tenga lugar (deliver-10): eso se mira antes que el lugar.
- En Festival todos reciben, sin lugar (deliver-06).
- Guarda con `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/awards.md`
- Leer: `src/awards.ts`
- Leer: `src/festival.ts`
- Leer: `src/live_boards.ts`
- Leer: `src/operations/list_awards.ts`

Y `npm run contract -- mark_award_delivered`.

## Listo cuando

- `npm run cases -- mark_award_delivered list_awards create_round_score` pasa.
- `npm run judge -- mark_award_delivered` pasa.
- En `test/quota.test.ts` está medido que, con alguien mirando, entregar un premio en una llave de 12 lee 300 filas o menos, y que la pantalla en vivo no lee ninguna después. Lo medido corrige «Poomsae y premiación» de `QUOTA.md`.

## Necesita

La tarea 83.
