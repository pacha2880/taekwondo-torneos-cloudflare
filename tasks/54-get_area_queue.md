# 54. Ver la cola de un área

Operación: `get_area_queue`

## Lograr

Cualquiera ve los combates de un área, con su llave, sus clubes y la hora estimada.

- Crear: `src/queue_view.ts`. La va a usar reordenar, y la forma del combate con su llave, sus clubes y su área la van a usar la pantalla en vivo y los combates de un atleta (grupo 6).
- `src/match_view.ts` ya muestra un combate por `id` o por llave: que también sirva por área. No repitas esa consulta.
- **Es la que más filas lee del grupo.** En el ensayo, unir otra vez los combates con su llave, su categoría y sus clubes leyó 494 filas con 34 combates. Traer con los combates el `bracket_id` y el `club_id`, y pedir aparte las llaves y los clubes sin repetir, leyó 264.
- Ordena en JavaScript: en SQL cada fila cuenta dos veces.
- `matches_start_at` puede tener microsegundos y `Date` solo guarda milésimas: hay que conservarlos (queue-27).

## Leer

- Leer: `rules/queues.md`
- Leer: `rules/match_view.md`
- Leer: `src/areas.ts`
- Leer: `src/match_view.ts`
- Leer: `src/category_view.ts`
- Leer: `src/category_name.ts`
- Leer: `src/stored_values.ts`

Y `npm run contract -- get_area_queue`.

## Listo cuando

- `npm run cases -- get_area_queue get_bracket forfeit_match` pasa.
- `npm run judge -- get_area_queue get_bracket forfeit_match` pasa.
- En `test/quota.test.ts` está medido que la cola de un área con 34 combates sin empezar lee 300 filas o menos. Lo medido corrige la sección «Áreas y colas» de `QUOTA.md`.

## Necesita

La tarea 53.
