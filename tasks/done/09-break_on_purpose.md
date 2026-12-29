# 09. Romper el código a propósito

## Lograr

Medir cuántos errores detectan las pruebas. Un error que nadie detecta es un caso que falta.

1. Haz una lista de 40 errores verosímiles repartidos entre las siete operaciones y lo que comparten: una comparación con el límite corrido, rojo por azul, una condición que falta, un orden al revés, un permiso de más, un dato que no se limpia, un guardado fuera de la transacción.
2. Pon uno por vez, corre `npm run cases` y después `npm run judge`, anota quién lo detectó y vuelve atrás con `git checkout -- src`.
3. Si un error no cambia ningún resultado posible, cámbialo por otro y dilo.

Para ir rápido, prueba cuatro errores a la vez, cada uno en su copia del repo fuera de esta carpeta, con `node_modules` y las partidas enlazadas. Corre los casos sin nombrar ninguno: si nombras un caso junto a una operación, `npm run cases` prueba solo ese caso y parece que nadie detectó el error.

- Crear: `MUTATIONS.md`. Una tabla: error, archivo, lo detectan los casos, lo detecta el juez.

## Leer

- Leer: `rules/match.md`
- Leer: `rules/medals.md`
- Leer: `rules/start.md`
- Leer: `rules/draw.md`

Y todo `src/`.

## Listo cuando

- `MUTATIONS.md` tiene los 40 errores y el total de cada columna.
- Por cada error que los casos no detectaron hay un caso nuevo, con sus vecinos y su fila en `rules/`. Van en un PR aparte, con la etiqueta que explica `AGENTS.md`.
- `git diff origin/main -- src` está vacío.

## Necesita

La tarea 08.
