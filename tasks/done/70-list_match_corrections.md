# 70. Ver la bitácora de un combate

Operación: `list_match_corrections`

## Lograr

Un administrador ve quién corrigió un combate, cuándo y qué resultado tenía antes.

- `previous` se guarda como JSON: aquí solo se lee.

## Leer

- Leer: `rules/corrections.md`
- Leer: `src/match_progress.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/operations/create_match_correction.ts`

Y `npm run contract -- list_match_corrections`.

## Listo cuando

- `npm run cases -- list_match_corrections create_match_correction` pasa.
- `npm run judge -- list_match_corrections create_match_correction` pasa.

## Necesita

La tarea 69.
