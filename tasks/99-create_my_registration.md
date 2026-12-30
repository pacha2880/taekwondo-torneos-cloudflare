# 99. Inscribir a un atleta mío

Operación: `create_my_registration`

## Lograr

La familia inscribe a su atleta mientras las inscripciones están abiertas. Quien entra y con qué errores ya lo resuelve `requireAccount`, de `src/accounts.ts`.

- Es `create_registration` con otro dueño, un solo estado y quién la hizo: comparte la comprobación de la modalidad y el guardado.
- La categoría de un torneo en preparación es 404: `requireVisibleCategory` sin nadie que pida.
- No se ve en la pantalla en vivo: `liveBoards.saveWhatIsNotShown`.

## Leer

- Leer: `rules/my_registrations.md`
- Leer: `rules/registrations.md`
- Leer: `src/accounts.ts`
- Leer: `src/registrations.ts`
- Leer: `src/operations/create_registration.ts`

Y `npm run contract -- create_my_registration`.

## Listo cuando

- `npm run cases -- create_my_registration create_registration` pasa.
- `npm run judge -- create_my_registration create_registration` pasa.

## Necesita

La tarea 94.
