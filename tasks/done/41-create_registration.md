# 41. Inscribir a un atleta

Operación: `create_registration`

## Lograr

El administrador inscribe a un atleta en una categoría donde encaja. Es lo que impide que tenga dos inscripciones de la misma modalidad en un torneo, y `update_athlete` cuenta con eso: al terminar, borra de `MEMORY.md` la línea que lo advierte.

- Crear: `src/registrations.ts`. Los datos de una inscripción, con su atleta y su categoría, y la comprobación de que el torneo admite cambios. Lo van a usar las otras siete del grupo.
- `src/eligibility.ts` hoy contesta sí o no. Haz que diga qué no encaja, con los textos y el orden de `rules/registrations.md`, y que `isEligible` salga de ahí: la regla queda en un solo lugar. Deja aparte la comparación del peso, que la va a usar el pesaje.
- El estado con el que nace ya lo calcula `src/registration_refit.ts` al mover a alguien: pásalo a `src/registrations.ts` y úsalo en los dos.

Al leer varias tablas juntas, `id`, `name` y `gender` se repiten: `json_object` en la consulta los separa.

## Leer

- Leer: `rules/registrations.md`
- Leer: `src/eligibility.ts`
- Leer: `src/registration_refit.ts`
- Leer: `src/athletes.ts`
- Leer: `src/category_view.ts`
- Leer: `src/category_access.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/create_athlete.ts`

Y `npm run contract -- create_registration`.

## Listo cuando

- `npm run cases -- create_registration update_athlete list_eligible_athletes list_eligible_categories` pasa. El caso enroll-42 también usa `delete_registration`: corre cuando esté la tarea 42.
- `npm run judge -- create_registration update_athlete list_eligible_athletes list_eligible_categories` pasa.

## Necesita

Nada.
