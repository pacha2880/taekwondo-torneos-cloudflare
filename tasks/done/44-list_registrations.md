# 44. Ver las inscripciones

Operación: `list_registrations`

## Lograr

El pesaje ve las inscripciones, todas o las de un torneo o una categoría.

Es la que más filas lee del grupo, y la pantalla del pesaje la puede pedir muchas veces. En el ensayo, buscar primero las inscripciones y después sus atletas y categorías por `id` leyó 2.117 filas con 300 inscritos en 60 categorías. Unir `registrations`, `categories` y `athletes` en una sola consulta, y pedir aparte los clubes, los grupos, las divisiones y las llaves, leyó 1.105. `src/operations/list_categories.ts` ya hace algo parecido con los grupos y las divisiones: compártelo.

Ordena en JavaScript: en SQL cada fila cuenta dos veces.

## Leer

- Leer: `rules/registrations.md`
- Leer: `src/registrations.ts`
- Leer: `src/category_view.ts`
- Leer: `src/athletes.ts`
- Leer: `src/operations/list_categories.ts`
- Leer: `src/operations/list_athletes.ts`

Y `npm run contract -- list_registrations`.

## Listo cuando

- `npm run cases -- list_registrations list_categories` pasa.
- `npm run judge -- list_registrations list_categories` pasa.
- En `test/quota.test.ts` está medido que un torneo de 242 categorías con 300 inscritos en 60 de ellas, y otros ocho torneos iguales guardados, lee 1.200 filas o menos, y una sola categoría, 30 o menos. Lo medido corrige la sección «Inscripción y pesaje» de `QUOTA.md`.

## Necesita

La tarea 41.
