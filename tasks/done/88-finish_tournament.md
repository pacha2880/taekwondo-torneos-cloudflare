# 88. Finalizar un torneo

Operación: `finish_tournament`

## Lograr

Un administrador cierra el torneo cuando ya no queda nada por jugar ni por puntuar.

- Los combates se miran antes que los puntajes (finish-12), y las categorías antes que las exhibiciones (finish-03).
- Una sola consulta por pregunta, no una por categoría.
- El cambio de estado se ve en la pantalla en vivo (finish-24): se guarda con `storage.transactionSync`, sin `saveWhatIsNotShown`.

## Leer

- Leer: `rules/finish.md`
- Leer: `src/tournament.ts`
- Leer: `src/category_name.ts`
- Leer: `src/operations/open_registration.ts`

Y `npm run contract -- finish_tournament`.

## Listo cuando

- `npm run cases -- finish_tournament stream_live_board` pasa.
- `npm run judge -- finish_tournament` pasa.

## Necesita

Nada.
