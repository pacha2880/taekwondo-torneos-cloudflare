# 123. Iniciar el torneo con las colas en el orden guardado

## Lograr

Al iniciar, `start_tournament` reparte y numera los combates según los bloques de la tarea 122. Si el torneo no tiene ningún bloque, todo queda como en `rules/start.md`, sin una sola diferencia.

**Repartir las categorías sin área:**

1. Una categoría de combate con combates pendientes va a un área que tenga su bloque. Si hay más de una, a la de menos carga, contada como hoy; con igual carga, a la de `id` menor.
2. Si ninguna tiene su bloque, va al área con menos carga de todo el torneo, como hoy.
3. Se reparten en el mismo orden de hoy: de la que tiene más combates a la que tiene menos, y con igual cantidad, por `id`.
4. Una categoría de poomsae o de Festival con inscritos va a un área que tenga su bloque. Si hay más de una, a la que tenga menos inscritos de ese bloque; con igual cantidad, a la de `id` menor. Van de la que tiene más inscritos a la que tiene menos. Si ninguna tiene el bloque, queda sin área, como hoy.

La que ya tenía área la conserva (`start-13`).

**Numerar cada cola:** por el lugar de su bloque en esa área, después por ronda, por `id` de categoría y por `slot`. Los combates cuyo bloque no está en esa área van al final, por ronda, como hoy.

| Situación | Cola |
|---|---|
| Un área con Infantil y después Cadete, una categoría de 4 en cada una | las dos semifinales y la final de Infantil, y después las tres de Cadete |

## Decidido

Pacha dijo que sí el 2026-12-31:

- **Cada edad termina con sus finales** antes de que empiece la siguiente.
- **El descanso entre combates no se calcula.** Con una sola categoría de 4, quien gana la segunda semifinal pelea enseguida la final. El orden es para empezar organizados, y la mesa mueve los combates sobre la marcha. Corrige la línea de `DECISIONS.md` que dice que la cola va por ronda para que nadie pelee dos veces seguidas: con un orden guardado vale solo dentro de cada bloque.
- **Una edad que nadie ordenó no frena el inicio:** va al final.

## Leer

- Leer: `src/area_queues.ts`
- Leer: `src/operations/start_tournament.ts`
- Leer: `rules/start.md`
- Leer: `rules/area_order.md`

## Listo cuando

- La parte 3 de `rules/start.md` lo dice, con un caso por fila, primero en rojo. Hay casos para: dos bloques en un área; el mismo en dos áreas, con cargas distintas e iguales; una edad sin bloque; una categoría que ya tenía área; un área con carga previa; poomsae en una y en dos áreas; poomsae sin bloque; Festival con y sin bloque; y una categoría de poomsae sin inscritos.
- `npm run judge -- start_tournament --all` sigue sin diferencias.
- `test/quota.test.ts` dice cuánto suma, y `QUOTA.md` queda al día.

## Necesita

- La 122. Toca `rules/` y `cases/`: lleva la etiqueta `cambia-reglas`, con el sí de Pacha de arriba.
