# 104. Desvincular un atleta

Operación: `unlink_athlete_from_account`

## Lograr

El administrador deja a un atleta sin cuenta. Comparte con `link_athlete_to_account` el cambio y la respuesta.

Con esta ya no queda ninguna operación sin escribir: quita de `test/api.test.ts` la prueba del 501.

## Leer

- Leer: `rules/accounts.md`
- Leer: `src/accounts.ts`
- Leer: `src/athletes.ts`
- Leer: `src/operations/link_athlete_to_account.ts`

Y `npm run contract -- unlink_athlete_from_account`.

## Listo cuando

- `npm run cases -- unlink_athlete_from_account read_my_athlete` pasa.
- `npm run judge -- unlink_athlete_from_account` pasa.

## Necesita

Las tareas 92 a 103: es la última.
