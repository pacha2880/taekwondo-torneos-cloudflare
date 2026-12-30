# 101. Ver las cuentas

Operación: `list_accounts`

## Lograr

El administrador busca una cuenta por su correo o su nombre, para vincularle un atleta.

Se busca como en `list_athletes`: comparte esa comparación.

`test/api.test.ts` usa `/accounts` como ejemplo de una operación sin escribir: cámbialo por `DELETE /api/v1/athletes/1/account`, la última que se escribe.

## Leer

- Leer: `rules/accounts.md`
- Leer: `src/accounts.ts`
- Leer: `src/text_search.ts`
- Leer: `src/operations/list_athletes.ts`

Y `npm run contract -- list_accounts`.

## Listo cuando

- `npm run cases -- list_accounts list_athletes` pasa.
- `npm run judge -- list_accounts list_athletes` pasa.

## Necesita

La tarea 92.
