# 62. Deshacer un llamado

Operación: `undo_match_call`

## Lograr

La mesa de control deshace un llamado hecho por error, aunque el combate ya esté listo. Se borran las dos marcas.

- Los 409 compartidos y guardar la fase ya están en `src/match_calls.ts`.

## Leer

- Leer: `rules/calls.md`
- Leer: `src/match_calls.ts`
- Leer: `src/operations/call_match_to_inspection.ts`

Y `npm run contract -- undo_match_call`.

## Listo cuando

- `npm run cases -- undo_match_call call_match_to_inspection` pasa.
- `npm run judge -- undo_match_call call_match_to_inspection` pasa.

## Necesita

La tarea 61.
