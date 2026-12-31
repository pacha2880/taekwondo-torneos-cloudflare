# 103. Vincular un atleta

Operación: `link_athlete_to_account`

## Lograr

El administrador le pone un atleta a una cuenta. No se ve en la pantalla en vivo: `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/accounts.md`
- Leer: `src/accounts.ts`
- Leer: `src/athletes.ts`
- Leer: `src/operations/get_athlete.ts`

Y `npm run contract -- link_athlete_to_account`.

## Listo cuando

- `npm run cases -- link_athlete_to_account read_my_athlete` pasa.
- `npm run judge -- link_athlete_to_account` pasa.

## Necesita

La tarea 94.
