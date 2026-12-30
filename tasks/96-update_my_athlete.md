# 96. Editar un atleta mío

Operación: `update_my_athlete`

## Lograr

La familia edita a uno de los suyos, y sus inscripciones se acomodan solo mientras están abiertas. Quien entra y con qué errores ya lo resuelve `requireAccount`, de `src/accounts.ts`.

- Es `update_athlete` con otro dueño, otro texto en el 409 del CI y otros estados: comparte todo lo demás.
- `src/registration_refit.ts` mira hoy el estado guardado, y bloquea solo en `IN_PROGRESS`. Para una familia cuenta el estado de ahora, con `currentStatus`: vencida la fecha límite es pesaje y se bloquea (myrefit-05).
- El nombre sale en la pantalla en vivo: aquí no va `saveWhatIsNotShown`.

## Leer

- Leer: `rules/my_athletes.md`
- Leer: `rules/athlete_update.md`
- Leer: `src/accounts.ts`
- Leer: `src/registration_refit.ts`
- Leer: `src/operations/update_athlete.ts`

Y `npm run contract -- update_my_athlete`.

## Listo cuando

- `npm run cases -- update_my_athlete update_athlete` pasa.
- `npm run judge -- update_my_athlete update_athlete` pasa.

## Necesita

La tarea 94.
