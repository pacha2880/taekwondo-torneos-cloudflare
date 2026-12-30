# 73. Ver las llaves de exhibición de un torneo

Operación: `list_exhibition_brackets`

## Lograr

Cualquiera ve todas las llaves de exhibición de un torneo.

- Cómo se muestra una llave ya está en `src/bracket_view.ts`.
- Es pública. Se buscan por `category_id IS NULL`, que tiene índice; `brackets.tournament_id` no lo tiene.

## Leer

- Leer: `rules/exhibition.md`
- Leer: `src/exhibitions.ts`
- Leer: `src/bracket_view.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/get_exhibition_bracket.ts`

Y `npm run contract -- list_exhibition_brackets`.

## Listo cuando

- `npm run cases -- list_exhibition_brackets` pasa.
- `npm run judge -- list_exhibition_brackets get_exhibition_bracket` pasa.

## Necesita

La tarea 72.
