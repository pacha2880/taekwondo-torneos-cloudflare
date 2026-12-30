# 36. Ver y buscar atletas

Operación: `list_athletes`

## Lograr

El administrador ve los atletas y los busca por un pedazo del nombre o del CI, sin importar mayúsculas ni tildes.

- Crear: `src/text_search.ts`. Un texto sin mayúsculas ni tildes, para comparar. Lo va a usar el aviso de atletas parecidos.

Tres cosas que no se ven a primera vista:

- `LIKE` de SQLite no sabe de tildes y toma `%` y `_` como comodines. Filtra en JavaScript.
- `normalize("NFD")` separa la tilde de la letra, y las marcas se quitan con `\p{M}`. Pasar a minúsculas, a mayúsculas y otra vez a minúsculas convierte `ß` y `ẞ` en `ss`; la sigma del final queda como `ς` y hay que cambiarla por `σ`.
- Ordenar en SQL cuenta dos veces cada fila. Ordena en JavaScript con `src/text_order.ts`.

## Leer

- Leer: `rules/athletes.md`
- Leer: `rules/data.md`
- Leer: `rules/dates_and_numbers.md`
- Leer: `src/access.ts`
- Leer: `src/athletes.ts`
- Leer: `src/text_order.ts`
- Leer: `src/operations/get_athlete.ts`

De `rules/dates_and_numbers.md` hace falta «La consulta». Y `npm run contract -- list_athletes`.

## Listo cuando

- `npm run cases -- list_athletes` pasa.
- `npm run judge -- list_athletes` pasa.
- En `test/` está medido que con 300 atletas de 20 clubes lee 370 filas o menos. El número medido va a la sección «Clubes y atletas» de `QUOTA.md`.

## Necesita

La tarea 35.
