# 51. Ver las áreas

Operación: `list_areas`

## Lograr

Cualquiera ve las áreas de un torneo; el token es opcional.

- Crear: `src/areas.ts`. Los datos de un área. Lo van a usar las otras siete del grupo.
- Ordena por `id`: sin pedirlo, SQLite puede devolverlas por nombre, por el índice de la tabla.

## Leer

- Leer: `rules/areas.md`
- Leer: `src/access.ts`
- Leer: `src/tournament.ts`
- Leer: `src/operations/get_tournament.ts`

Y `npm run contract -- list_areas`.

## Listo cuando

- `npm run cases -- list_areas` pasa.
- `npm run judge -- list_areas` pasa.

## Necesita

Nada.
