# 75. Borrar una llave de exhibición

Operación: `delete_exhibition_bracket`

## Lograr

Un administrador borra una llave sin rounds cargados, y las colas de sus áreas se vuelven a numerar.

- Un combate apunta al siguiente, y una corrección a su combate: hay que soltarlos antes de borrar.
- `src/area_queues.ts` ya sabe numerar de nuevo una cola. Los combates pueden estar en áreas distintas, o en ninguna (delexhibition-01 y delexhibition-18).

## Leer

- Leer: `rules/exhibition.md`
- Leer: `src/exhibitions.ts`
- Leer: `src/area_queues.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/delete_area.ts`

Y `npm run contract -- delete_exhibition_bracket`.

## Listo cuando

- `npm run cases -- delete_exhibition_bracket get_exhibition_bracket list_exhibition_candidates list_match_corrections get_area_queue get_live_board` pasa.
- `npm run judge -- delete_exhibition_bracket get_exhibition_bracket` pasa.

## Necesita

Las tareas 70 y 74.
