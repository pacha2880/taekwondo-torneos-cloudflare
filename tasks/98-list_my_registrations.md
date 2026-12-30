# 98. Ver mis inscripciones

Operación: `list_my_registrations`

## Lograr

La familia ve las inscripciones de sus atletas. Quien entra y con qué errores ya lo resuelve `requireAccount`, de `src/accounts.ts`.

`showRegistrations` ya arma la respuesta: le falta filtrar por cuenta. Con `tournament_id` además de la cuenta, SQLite empieza por las categorías del torneo y lee 921 filas en vez de 27: pide las de la cuenta y filtra el torneo después.

## Leer

- Leer: `rules/my_registrations.md`
- Leer: `rules/registrations.md`
- Leer: `src/accounts.ts`
- Leer: `src/registrations.ts`
- Leer: `src/operations/list_registrations.ts`

Y `npm run contract -- list_my_registrations`.

## Listo cuando

- `npm run cases -- list_my_registrations list_registrations` pasa.
- `npm run judge -- list_my_registrations list_registrations` pasa.
- En `test/quota.test.ts` está medido que una familia con dos inscripciones lee 60 filas o menos, con y sin `tournament_id`, con otros ocho torneos guardados.

## Necesita

La tarea 92.
