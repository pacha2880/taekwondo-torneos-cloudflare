# 48. Descalificar por peso

Operación: `disqualify_for_weight`

## Lograr

El pesaje descalifica a quien no entró la primera vez, sin darle un segundo pesaje.

Es la misma decisión que `allow_second_weigh_in`, con otro estado final.

## Leer

- Leer: `rules/weigh_in.md`
- Leer: `src/weigh_in.ts`
- Leer: `src/operations/allow_second_weigh_in.ts`

Y `npm run contract -- disqualify_for_weight`.

## Listo cuando

- `npm run cases -- disqualify_for_weight` pasa.
- `npm run judge -- disqualify_for_weight` pasa.
- Las ocho operaciones del grupo juntas pasan el juez: `npm run judge -- create_registration list_registrations update_registration_category delete_registration record_weigh_in clear_weigh_in allow_second_weigh_in disqualify_for_weight`.

## Necesita

Las tareas 43, 44, 46 y 47.
