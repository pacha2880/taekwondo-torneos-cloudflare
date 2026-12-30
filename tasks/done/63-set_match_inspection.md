# 63. Marcar la inspección

Operación: `set_match_inspection`

## Lograr

El inspector marca o desmarca cada lado. La fase sale sola de las dos marcas: nadie la manda.

- El rol es `INSPECTOR`: la mesa de control no puede.
- Que un campo nulo o ausente no cambie nada ya está en `src/validation.ts` (`unchangedIfNull`), igual que leer un verdadero o falso (`yesOrNo`). Cuidado con `false`: sí cambia (inspect-06 a inspect-08).

## Leer

- Leer: `rules/calls.md`
- Leer: `src/match_calls.ts`
- Leer: `src/validation.ts`
- Leer: `src/operations/call_match_to_inspection.ts`

Y `npm run contract -- set_match_inspection`.

## Listo cuando

- `npm run cases -- set_match_inspection` pasa.
- `npm run judge -- set_match_inspection call_match_to_inspection undo_match_call` pasa.

## Necesita

La tarea 62.
