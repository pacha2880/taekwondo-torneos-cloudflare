# 52. Crear un área

Operación: `create_area`

## Lograr

El administrador agrega un área, en cualquier estado del torneo.

- Un texto que cumple un patrón es nuevo en `src/validation.ts`: el error es `string_pattern_mismatch`. Un texto con medio emoji se rechaza antes, como en los demás campos.
- El color no se recorta. Un salto de línea al final tampoco vale.
- El nombre y la búsqueda de uno repetido en el torneo van en `src/areas.ts`: los usa también editar.

## Leer

- Leer: `rules/areas.md`
- Leer: `src/areas.ts`
- Leer: `src/validation.ts`
- Leer: `src/tournament.ts`
- Leer: `src/clubs.ts`
- Leer: `src/operations/create_club.ts`

Y `npm run contract -- create_area`.

## Listo cuando

- `npm run cases -- create_area` pasa.
- `npm run judge -- create_area` pasa.

## Necesita

La tarea 51.
