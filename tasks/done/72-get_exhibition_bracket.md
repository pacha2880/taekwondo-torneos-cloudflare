# 72. Ver una llave de exhibición

Operación: `get_exhibition_bracket`

## Lograr

Cualquiera ve una llave de exhibición con sus combates.

- Crear: `src/bracket_view.ts`, con cómo se muestra una llave. Hoy está dentro de `get_bracket`: que la usen las dos.
- La llave y su 404 van en `src/exhibitions.ts`: los usa también borrarla. Una llave de categoría no se ve por aquí (exhibition-03).

## Leer

- Leer: `rules/exhibition.md`
- Leer: `src/exhibitions.ts`
- Leer: `src/access.ts`
- Leer: `src/match_view.ts`
- Leer: `src/operations/get_bracket.ts`

Y `npm run contract -- get_exhibition_bracket`.

## Listo cuando

- `npm run cases -- get_exhibition_bracket get_bracket` pasa.
- `npm run judge -- get_exhibition_bracket get_bracket` pasa.

## Necesita

La tarea 71.
