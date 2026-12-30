# 22. Ver una categoría

Operación: `get_category`

## Lograr

Cualquiera ve una categoría con su nombre completo; las de un torneo en preparación, solo un `ADMIN`.

- Crear: `src/category_view.ts`. Los datos de una categoría tal como salen. Los va a usar `list_categories`.

`src/operations/get_bracket.ts` ya busca el torneo de una categoría y responde 404 si no se puede ver. Pasa eso a un archivo compartido y úsalo en las dos.

## Leer

- Leer: `rules/categories.md`
- Leer: `rules/data.md`
- Leer: `src/access.ts`
- Leer: `src/category_name.ts`
- Leer: `src/festival.ts`
- Leer: `src/stored_values.ts`
- Leer: `src/operations/get_bracket.ts`

Y `npm run contract -- get_category`.

## Listo cuando

- `npm run cases -- get_category get_bracket` pasa.
- `npm run judge -- get_category get_bracket` pasa.

## Necesita

Nada. Se puede hacer a la vez que la 18.
