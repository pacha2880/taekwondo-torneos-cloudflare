# 95. Crear un atleta mío

Operación: `create_my_athlete`

## Lograr

La familia crea un atleta, que nace en su cuenta. Quien entra y con qué errores ya lo resuelve `requireAccount`, de `src/accounts.ts`.

- Es `create_athlete` con un tope, otro texto en el 409 y `account_id`: comparte los campos y el guardado, no los copies.
- El tope se cuenta dentro de la transacción.
- Un atleta nuevo no se ve en la pantalla en vivo: se guarda con `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/my_athletes.md`
- Leer: `rules/athletes.md`
- Leer: `src/accounts.ts`
- Leer: `src/athletes.ts`
- Leer: `src/operations/create_athlete.ts`

Y `npm run contract -- create_my_athlete`.

## Listo cuando

- `npm run cases -- create_my_athlete create_athlete list_my_athletes` pasa.
- `npm run judge -- create_my_athlete create_athlete` pasa.

## Necesita

La tarea 93.
