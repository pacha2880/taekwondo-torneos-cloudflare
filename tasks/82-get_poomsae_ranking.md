# 82. Ver la clasificación de poomsae

Operación: `get_poomsae_ranking`

## Lograr

Cualquiera ve el orden de una categoría de poomsae.

- Quién la ve es lo mismo que en `list_category_registrants`, y va antes de mirar si es de poomsae (poomsaeranking-16).
- Es pública, y hay menores: solo salen los siete campos de la regla.

## Leer

- Leer: `rules/poomsae.md`
- Leer: `src/category_access.ts`
- Leer: `src/registrants_access.ts`
- Leer: `src/operations/list_category_registrants.ts`

Y `npm run contract -- get_poomsae_ranking`.

## Listo cuando

- `npm run cases -- get_poomsae_ranking list_category_registrants create_poomsae_score_correction` pasa. Si la 80 falta, scorecorrect-02 queda para ella.
- `npm run judge -- get_poomsae_ranking` pasa.

## Necesita

Nada: se puede hacer antes que las demás.
