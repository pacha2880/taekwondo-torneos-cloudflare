# 128. Marcar quién participó en Festival

## Para qué

Pacha eligió el 2026-12-31 que, además de crear combates, haya una lista de Festival para marcar quién participó: siempre falta alguien, y otros van sin llegar a pelear.

## Lograr

Un inscrito en Festival **participó** si terminó un combate de Festival o si la mesa lo marcó a mano.

| Operación | Ruta | Quién |
|---|---|---|
| `list_festival_registrants` | `GET /api/v1/tournaments/{tournament_id}/festival-registrants` | `CONTROL_TABLE` |
| `mark_festival_participation` | `PUT /api/v1/registrations/{registration_id}/festival-participation` | `CONTROL_TABLE` |
| `clear_festival_participation` | `DELETE /api/v1/registrations/{registration_id}/festival-participation` | `CONTROL_TABLE` |

- **La lista** trae a los inscritos de las dos categorías de Festival, por nombre y después por `id`: `registration_id`, `athlete_id`, `name`, `club_name`, `category_id`, `gender`, `participated` y `matches`, en cuántos combates de Festival está. Sin CI, fecha de nacimiento, peso ni estatura. Sirve también para elegir a quién poner en un combate.
- **Marcar** responde 200 con esa fila, y repetirlo también. **Quitar** responde 204, y repetirlo también: la mesa carga desde el celular, con mala señal.
- Quitar la marca de quien ya peleó no la cambia: sigue en `true` por el combate.
- Las dos últimas miran, en orden: la inscripción no existe, 404 con el texto que ya usan las de poomsae; no es de Festival, 422 `La inscripción no es de Festival`; el torneo no está en curso, 409 `La participación en Festival solo se marca con el torneo en curso`.

**El ranking no cambia en esta tarea:** cada inscrito en Festival sigue sumando `points_festival`, haya participado o no. Que sumen solo los que participaron está sin decidir, en `BACKLOG.md`.

## Leer

- Leer: `src/operations/mark_absence.ts`
- Leer: `src/poomsae.ts`
- Leer: `src/exhibitions.ts`

De `rules/poomsae.md`, la parte de los ausentes.

## Listo cuando

- Las reglas están en `rules/festival.md`, con un caso por fila, primero en rojo. Hay casos para: marcar y quitar dos veces; quien peleó, quien tiene un combate pendiente y quien no tiene ninguno; quien se retiró; un combate borrado después; uno de combate y uno de poomsae; cada estado del torneo; y que no salgan los cuatro datos privados.
- `delete_registration` y los cambios de categoría no dejan marcas sueltas.
- Las operaciones están en `contract/`, `rules/access.md` y `CONTRACT.md`, y `QUOTA.md` dice cuánto lee la lista.
- El juez entero sigue sin diferencias.

## Necesita

- La 127. Toca `contract/`, `rules/`, `cases/` y la base: lleva la etiqueta `cambia-reglas`, con lo que eligió Pacha arriba como su sí.
