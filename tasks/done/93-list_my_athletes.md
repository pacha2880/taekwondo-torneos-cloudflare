# 93. Ver mis atletas

Operación: `list_my_athletes`

## Lograr

La familia ve a sus atletas, con todos sus datos. Quien entra y con qué errores ya lo resuelve `requireAccount`, de `src/accounts.ts`.

Es `list_athletes` sin búsqueda y solo con los suyos: `athletes` tiene un índice por `account_id`. Comparte el orden.

## Leer

- Leer: `rules/my_athletes.md`
- Leer: `src/accounts.ts`
- Leer: `src/athletes.ts`
- Leer: `src/operations/list_athletes.ts`

Y `npm run contract -- list_my_athletes`.

## Listo cuando

- `npm run cases -- list_my_athletes list_athletes` pasa.
- `npm run judge -- list_my_athletes list_athletes` pasa.

## Necesita

La tarea 92.
