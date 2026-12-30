# 47. Habilitar el segundo pesaje

Operación: `allow_second_weigh_in`

## Lograr

El pesaje le da otra oportunidad a quien no entró la primera vez.

`disqualify_for_weight` es la otra decisión y solo cambia el estado que queda: deja lo común en `src/weigh_in.ts`.

No lleva cuerpo. Si llega uno, ni se lee.

## Leer

- Leer: `rules/weigh_in.md`
- Leer: `src/weigh_in.ts`
- Leer: `src/registrations.ts`
- Leer: `src/operations/record_weigh_in.ts`

Y `npm run contract -- allow_second_weigh_in`.

## Listo cuando

- `npm run cases -- allow_second_weigh_in` pasa.
- `npm run judge -- allow_second_weigh_in` pasa.

## Necesita

La tarea 45.
