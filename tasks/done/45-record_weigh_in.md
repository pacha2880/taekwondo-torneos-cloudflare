# 45. Cargar un peso

Operación: `record_weigh_in`

## Lograr

El pesaje carga el peso de la balanza: el primero o, si ya se lo permitieron, el segundo. Que no entre no es un error.

- Crear: `src/weigh_in.ts`. Buscar la inscripción y comprobar, en el orden de las reglas, que el torneo esté en pesaje, que ella se pese y que su estado sea uno de los que admite la operación. Lo van a usar las otras tres del pesaje.
- Si entra o no lo dice la comparación del peso de `src/eligibility.ts`, la misma de inscribir.
- «Mayor que 0» es un límite nuevo para `decimalNumber` en `src/validation.ts`, y se mira antes que los decimales. `"nan"` tampoco es mayor que 0.

## Leer

- Leer: `rules/weigh_in.md`
- Leer: `src/registrations.ts`
- Leer: `src/eligibility.ts`
- Leer: `src/validation.ts`
- Leer: `src/weight.ts`
- Leer: `src/tournament.ts`

Y `npm run contract -- record_weigh_in`.

## Listo cuando

- `npm run cases -- record_weigh_in create_athlete update_category_structure` pasa: los otros dos usan los mismos pesos.
- `npm run judge -- record_weigh_in create_athlete update_category_structure` pasa.

## Necesita

La tarea 42.
