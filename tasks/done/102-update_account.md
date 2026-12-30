# 102. Desactivar una cuenta

Operación: `update_account`

## Lograr

El administrador desactiva o reactiva una cuenta. No se ve en la pantalla en vivo: `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/accounts.md`
- Leer: `src/accounts.ts`
- Leer: `src/validation.ts`
- Leer: `src/operations/update_team_user.ts`

Y `npm run contract -- update_account`.

## Listo cuando

- `npm run cases -- update_account read_my_account` pasa.
- `npm run judge -- update_account` pasa.

## Necesita

La tarea 92.
