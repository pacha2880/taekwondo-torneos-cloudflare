# 113. En la premiación, sin lugar quien no llegó al mínimo

## Lograr

Cierra gap-as. Pacha lo decidió el 2026-12-30.

El único inscrito de una categoría de poomsae que no llega ni al mínimo de bronce no lleva medalla (`podium-24`), pero la premiación lo muestra en el lugar 1, y alguien le puede entregar un oro.

**La regla nueva:** con un solo inscrito en la categoría, si tiene puntaje y no lleva medalla, `place_min` y `place_max` son nulos en `list_awards`, `mark_award_delivered` y `unmark_award_delivered`.

Como ya no tiene lugar, `mark_award_delivered` responde 409. El texto que hay, `Todavía no tiene lugar: sigue compitiendo o quedó descalificado en el pesaje`, no dice lo que pasó. Lleva uno propio, como el del ausente: `No llegó al puntaje mínimo: no tiene lugar`. Si ya estaba entregado, sigue el 200 sin cambios (`deliver-10`).

**No cambia:**

- `get_poomsae_ranking`: sigue primero (`poomsaeranking-05`), porque ahí solo se ordenan los puntajes.
- Con dos inscritos o más, aunque nadie llegue a los mínimos (`podium-19`) o solo uno tenga puntaje (`podium-20`).

## El juez

Las partidas `award-…` graban ese lugar 1: 24 filas en 4 partidas, contado el 2026-12-30. Haz el mismo cambio en `dev` de la API anterior y vuelve a grabar esa clase. No saltes partidas.

## Leer

- Leer: `rules/awards.md`
- Leer: `src/awards.ts`
- Leer: `src/operations/mark_award_delivered.ts`

De `rules/medals.md`, la parte «Medallas de poomsae».

## Listo cuando

- `awards-23` dice nulos. Hay casos, primero en rojo, para: justo el mínimo de bronce, que es 3; 0,01 menos; mínimos nulos, que es 1; entregarle el premio; y uno que ya lo tenía entregado.
- La regla está en `rules/awards.md`, y gap-as ya no está en `rules/gaps.md`.
- `npm run judge -- list_awards --all` pasa con las partidas nuevas.

## Necesita

- El repo `taekwondo-tournament-manager`. Toca `rules/`, `cases/` y `judge/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
