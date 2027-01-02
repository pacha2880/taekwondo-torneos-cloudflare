# 115. Al borrar un área, la categoría que tiene otra conserva la suya

## Lograr

Cierra gap-aa. Pacha lo decidió el 2026-12-31.

La categoría tiene asignada el área 1, la mesa movió uno solo de sus combates al área 2, y un administrador borra la 2. Hoy ese combate pasa al área con menos carga, por ejemplo la 3, y toda la categoría queda asignada a la 3, aunque el resto de sus combates sigue en la 1 (`delarea-15`).

**La regla nueva:** la categoría solo recibe el área de sus combates si se quedó sin ninguna. Si tiene asignada otra que no es la borrada, la conserva.

**No cambia:**

- A dónde van los combates: por llave, al área con menos carga, aunque no sea la de su categoría.
- La categoría que tenía el área borrada: pasa a la que recibe sus combates, o queda sin área si no tenía pendientes (`delarea-14`).
- La que ya no tenía área asignada y sí combates en la cola: toma la que los recibe.

## El juez

Las partidas graban lo de hoy: 8 pasos en 8 partidas, de las clases `area`, `exhibition` y `live`, contado el 2026-12-31. Haz el mismo cambio en `dev` de la API anterior y vuelve a grabar esas clases. No saltes partidas. Comprueba, contando otra vez, que las nuevas siguen teniendo el caso.

## Leer

- Leer: `src/area_queues.ts`
- Leer: `src/operations/delete_area.ts`

De `rules/areas.md`, la parte «Borrar un área».

## Listo cuando

- `delarea-15` dice que la categoría conserva la suya, primero en rojo. Hay un caso para la categoría sin área asignada que tenía combates en la cola.
- El punto 4 de «Borrar un área» dice la regla nueva, y gap-aa ya no está en `rules/gaps.md`.
- `npm run judge -- delete_area --all` pasa con las partidas nuevas.

## Necesita

- El repo `taekwondo-tournament-manager`. Toca `rules/`, `cases/` y `judge/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
- Si se hace cerca de otra tarea que vuelve a grabar las mismas clases, conviene grabarlas una sola vez.
