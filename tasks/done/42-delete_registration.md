# 42. Retirar a un atleta

Operación: `delete_registration`

## Lograr

El administrador borra una inscripción. Es la primera operación que responde 204: sin cuerpo, `http.body(null, 204)`.

Agrega a `src/registrations.ts` cómo se busca una inscripción con su torneo, o se responde 404. Lo van a usar cambiar de categoría y todo el pesaje, que además necesita los límites de peso de su categoría.

Los podios y el ranking guardados se borran solos: ya lo hace un disparador de la base.

## Leer

- Leer: `rules/registrations.md`
- Leer: `src/registrations.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/create_registration.ts`
- Leer: `src/operations/undo_forfeit.ts`

Y `npm run contract -- delete_registration`.

## Listo cuando

- `npm run cases -- delete_registration create_registration` pasa.
- `npm run judge -- delete_registration create_registration` pasa.

## Necesita

La tarea 41.
