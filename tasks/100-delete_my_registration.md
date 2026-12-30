# 100. Retirar a un atleta mío

Operación: `delete_my_registration`

## Lograr

La familia retira a su atleta mientras las inscripciones están abiertas, aunque lo haya inscrito el organizador. Quien entra y con qué errores ya lo resuelve `requireAccount`, de `src/accounts.ts`.

Una inscripción ajena es 404 antes de mirar el torneo. Lo que cuenta es de quién es el atleta hoy, no quién hizo la inscripción. Se guarda con `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/my_registrations.md`
- Leer: `src/accounts.ts`
- Leer: `src/registrations.ts`
- Leer: `src/operations/delete_registration.ts`

Y `npm run contract -- delete_my_registration`.

## Listo cuando

- `npm run cases -- delete_my_registration create_my_registration delete_registration` pasa.
- `npm run judge -- delete_my_registration delete_registration` pasa.

## Necesita

La tarea 99.
