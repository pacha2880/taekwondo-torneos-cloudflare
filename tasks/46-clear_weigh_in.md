# 46. Borrar un pesaje

Operación: `clear_weigh_in`

## Lograr

El pesaje corrige un error de carga: la inscripción vuelve a quedar sin pesar, sin ninguno de los dos pesos.

Admite cualquier estado menos `NOT_REQUIRED`, también uno que ya está sin pesar.

## Leer

- Leer: `rules/weigh_in.md`
- Leer: `src/weigh_in.ts`
- Leer: `src/registrations.ts`
- Leer: `src/operations/record_weigh_in.ts`

Y `npm run contract -- clear_weigh_in`.

## Listo cuando

- `npm run cases -- clear_weigh_in record_weigh_in` pasa: un caso usa las dos.
- `npm run judge -- clear_weigh_in record_weigh_in` pasa.

## Necesita

La tarea 45.
