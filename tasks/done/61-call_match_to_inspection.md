# 61. Llamar un combate a inspección

Operación: `call_match_to_inspection`

## Lograr

La mesa de control llama a los dos atletas de un combate.

- Crear: `src/match_calls.ts`, con los 409 de «ya terminó» y «ya tiene rounds», que cambian solo en el final del texto, y con guardar la fase y las marcas. Lo van a usar deshacer el llamado y marcar la inspección.
- `findMatch` tiene que traer también la fase y las dos marcas.
- El pedido no lleva cuerpo: no lo leas (call-20).

## Leer

- Leer: `rules/calls.md`
- Leer: `src/match_progress.ts`
- Leer: `src/match_view.ts`
- Leer: `src/operations/undo_forfeit.ts`

Y `npm run contract -- call_match_to_inspection`.

## Listo cuando

- `npm run cases -- call_match_to_inspection` pasa.
- `npm run judge -- call_match_to_inspection` pasa.

## Necesita

La tarea 60.
