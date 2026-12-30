# 83. Ver la premiación

Operación: `list_awards`

## Lograr

La mesa de premiación ve el lugar de cada competidor y si ya recibió lo suyo.

- Crear: `src/awards.ts`, con las filas de un torneo o de una sola categoría. Las usan las tres tareas que siguen, que solo leen una categoría.
- `findMedals` ya dice quién lleva cada medalla, pero solo de un torneo entero: que acepte también una categoría. No repitas esa regla.
- Quien perdió una semifinal queda 3–4 hasta que se decide la final, y después 4–4 si no lleva medalla (awards-02 y awards-08).
- El único competidor de poomsae que no llega a ningún mínimo sale con lugar 1 y sin medalla (awards-23): es lo de hoy.
- Lee los combates y los inscritos una vez cada uno: buscar el combate perdido de cada inscrito por separado lee la mitad más.

## Leer

- Leer: `rules/awards.md`
- Leer: `src/medals.ts`
- Leer: `src/published_results.ts`
- Leer: `src/category_name.ts`
- Leer: `src/operations/list_exhibition_candidates.ts`

Y `npm run contract -- list_awards`.

## Listo cuando

- `npm run cases -- list_awards list_tournament_podiums get_tournament_ranking list_exhibition_candidates` pasa.
- `npm run judge -- list_awards list_tournament_podiums list_exhibition_candidates` pasa.
- En `test/quota.test.ts` está medido que la lista del torneo de 300 inscritos lee 4.200 filas o menos. Lo medido corrige «Poomsae y premiación» de `QUOTA.md`.

## Necesita

La tarea 77, por los puntajes que piden sus partidas.
