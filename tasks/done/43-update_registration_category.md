# 43. Cambiar una inscripción de categoría

Operación: `update_registration_category`

## Lograr

El administrador pasa una inscripción a otra categoría del mismo torneo y la misma modalidad.

- Mandar la que ya tenía no cambia nada: conserva el pesaje, aunque el atleta ya no encaje ahí.
- Mover una inscripción ya está escrito, en `src/registration_refit.ts` o donde lo haya dejado la tarea 41. Úsalo.
- Los textos de por qué no encaja son los de inscribir.

## Leer

- Leer: `rules/registrations.md`
- Leer: `src/registrations.ts`
- Leer: `src/registration_refit.ts`
- Leer: `src/eligibility.ts`
- Leer: `src/athletes.ts`
- Leer: `src/operations/create_registration.ts`

Y `npm run contract -- update_registration_category`.

## Listo cuando

- `npm run cases -- update_registration_category update_athlete` pasa.
- `npm run judge -- update_registration_category update_athlete` pasa.

## Necesita

La tarea 42.
