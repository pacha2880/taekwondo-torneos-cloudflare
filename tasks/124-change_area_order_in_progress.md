# 124. Cambiar el orden de las áreas con el torneo en curso

## Lograr

El cronograma se atrasa, poomsae se alarga y un área se vacía. `replace_area_order` tiene que servir también con el torneo en curso: el 409 de «antes de iniciar» desaparece. El de torneo finalizado queda.

**No se mueven:** los combates terminados, los que están en combate, los llamados y los listos. Conservan su área, su fase y sus marcas de inspección.

**Los demás pendientes:**

1. Una categoría cuyo bloque no está en su área, pero sí en otra, pasa a esa: si hay más de una, a la que tenga menos combates por pelear; con igual cantidad, a la de `id` menor. Pasan los combates suyos que se pueden mover. Una de poomsae con algún puntaje o ausencia no cambia de área.
2. Si su bloque no está en ninguna, la categoría se queda donde estaba.
3. Un combate que la mesa movió solo a otra área se queda ahí si esa área tiene su bloque; si no, vuelve al área de su categoría.
4. Cada cola que cambia se numera desde 1: primero los que no se mueven, en el orden que tenían; después los demás, por bloque, ronda, `id` de categoría y `slot`; al final los que no tienen bloque en esa área y los de exhibición, en el orden que tenían.

**Enviar el mismo orden que ya está guardado no cambia nada:** un reintento con mala señal no borra lo que la mesa ordenó a mano.

Responde 200 con el orden, igual que antes de iniciar.

## Decidido

Pacha dijo que sí el 2026-12-31:

- **Un orden distinto reemplaza lo que la mesa ordenó a mano** entre los que se pueden mover. La pantalla tiene que avisarlo y pedir confirmación.
- **Los llamados no se mueven:** esos atletas ya están yendo a esa área.

## Cuidado

- Mover combates cambia la pantalla en vivo, y leerla entera cuesta hasta 4.072 filas (`QUOTA.md`). Pasa pocas veces en el día; mídelo.
- Los combates de una categoría pueden quedar en dos áreas: los llamados en la vieja y los demás en la nueva. Ya pasa hoy con `assign_areas_to_categories`.

## Leer

- Leer: `src/area_queues.ts`
- Leer: `src/live_boards.ts`
- Leer: `rules/area_order.md`
- Leer: `rules/category_areas.md`

## Listo cuando

- `rules/area_order.md` lo dice, con un caso por fila, primero en rojo. Hay casos para cada punto de arriba, uno llamado y uno listo, uno en combate, uno de exhibición, el mismo orden enviado dos veces tras reordenar a mano, y un área que se queda vacía.
- La pantalla en vivo avisa el cambio a quien la está mirando.
- El juez entero sigue sin diferencias.

## Necesita

- La 123. Toca `rules/` y `cases/`: lleva la etiqueta `cambia-reglas`, con el sí de Pacha de arriba.
