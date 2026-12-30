# 77. Cargar un puntaje de poomsae

Operación: `record_score`

## Lograr

La mesa carga el puntaje final de un competidor de poomsae, una sola vez.

- Crear: `src/poomsae.ts`. Buscar la inscripción con sus tres primeras respuestas (404, 422 y 409 del estado) lo usan las cuatro operaciones que guardan; mostrar un puntaje con sus correcciones, también la de corregir. Que cada cosa salga de un solo lugar.
- El formato del puntaje ya existe en `src/operations/update_category_structure.ts`, para los mínimos: que los dos usen el mismo.
- Guarda con `liveBoards.saveWhatIsNotShown`: un puntaje no se ve en la pantalla en vivo. Los casos no lo notan.
- Los podios guardados se borran solos con un disparador: no hagas nada para eso.

## Leer

- Leer: `rules/poomsae.md`
- Leer: `src/registrations.ts`
- Leer: `src/operations/update_category_structure.ts`

Y `npm run contract -- record_score`.

## Listo cuando

- `npm run cases -- record_score list_tournament_podiums update_category_structure` pasa.
- `npm run judge -- record_score` pasa.
- En `test/quota.test.ts` está medido que, con alguien mirando, cargar un puntaje en una categoría de 10 lee 50 filas o menos, y que la pantalla en vivo no lee ninguna después. Lo medido corrige «Poomsae y premiación» de `QUOTA.md`.

## Necesita

Nada: es la primera del grupo 8.
