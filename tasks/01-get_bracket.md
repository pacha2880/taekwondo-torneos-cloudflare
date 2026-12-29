# 01. Ver una llave

Operación: `get_bracket`

## Lograr

Cualquiera puede ver la llave de una categoría, con sus combates y rounds. Es la primera operación: deja listas las piezas que usan todas las demás.

- Crear: `src/access.ts`. Quién hace el pedido y si puede, incluido el token opcional.
- Crear: `src/validation.ts`. Los números de la ruta y los campos del cuerpo, con la forma exacta del 422.
- Crear: `src/problems.ts`. Un error con su estado y su `detail`, convertido en respuesta en un solo lugar de `src/api.ts`.
- Crear: `src/stored_values.ts`. Horas, fechas y listas cerradas, de la base a la respuesta.
- Crear: `src/match_view.ts`. Cómo se muestra un combate.

## Leer

- Leer: `rules/access.md`
- Leer: `rules/validation.md`
- Leer: `rules/data.md`
- Leer: `rules/match.md`
- Leer: `src/schema.sql`
- Leer: `src/api.ts`
- Leer: `src/operations/health_check.ts`

Y `npm run contract -- get_bracket`.

De `rules/match.md` alcanza con «Palabras», «Cómo se muestra un combate» y «Ver una llave».

## Listo cuando

- `npm run cases -- get_bracket` pasa.
- `npm run judge -- get_bracket` pasa.
- La llave se lee con una cantidad fija de consultas, sin una por combate.

## Necesita

Nada.
