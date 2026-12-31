# 125. No dar una hora estimada falsa después de poomsae

## Lograr

Si poomsae va primero en un área, los combates que siguen muestran hoy una hora como si poomsae no ocupara nada: los padres llegan a una hora que no es. Nadie sabe cuánto dura poomsae, así que no se inventa.

**La regla nueva,** en un área cuyo orden tiene el bloque de poomsae con inscritos en ella:

1. Mientras a alguno le falte puntaje o ausencia, `estimated_start_at` es nulo en los combates cuyo bloque va después de poomsae, y en los que no tienen bloque en esa área. Los de antes se calculan como hoy.
2. Cuando ya no falta ninguno, para esos combates se parte de lo que haya pasado más tarde: la hora del último puntaje de poomsae cargado en esa área o la de hoy, el último combate terminado o la hora de inicio.

Vale donde sale la hora estimada: `get_area_queue`, `reorder_area_queue`, la pantalla en vivo, `list_athlete_matches` y `list_club_matches`. El campo ya admite nulo: el contrato no cambia.

## Decidido

Pacha dijo que sí el 2026-12-31 a dejar sin hora lo que va después de poomsae:

- **Nulo, y no una hora aproximada:** la página puede decir «después de poomsae».
- **Una ausencia no guarda hora**, así que no cuenta para el punto 2. Si nadie tiene puntaje, vale lo de hoy.
- **Festival no cambia ninguna hora:** no se carga nada que diga cuándo termina.

## Cuidado

Hoy cargar un puntaje no toca la pantalla en vivo, y se avisa con `saveWhatIsNotShown`. Ahora puede cambiar horas. Si eso obliga a leer la pantalla entera, son hasta 4.072 filas por cada competidor: con 40, un 3 % del cupo. Lee solo cuántos faltan en esa área.

## Leer

- Leer: `src/queue_view.ts`
- Leer: `src/live_boards.ts`
- Leer: `src/poomsae.ts`
- Leer: `rules/area_order.md`

De `rules/queues.md`, la parte «Ver la cola».

## Listo cuando

- `rules/queues.md` lo dice, con un caso por fila, primero en rojo. Hay casos para: falta uno; el último es una ausencia; se borra una ausencia, o se corrige un puntaje a nulo, y vuelve a faltar uno; un combate de antes de poomsae y uno de después; poomsae sin inscritos en esa área; el último puntaje más tarde y más temprano que el último combate; y un torneo sin hora de inicio, que sigue todo nulo.
- La pantalla en vivo manda las horas nuevas cuando se carga el último puntaje.
- `QUOTA.md` dice cuánto suma cargar los puntajes, medido en `test/quota.test.ts`.
- En `BACKLOG.md`, la fila del atleta que compite en poomsae y en combate ya no dice que poomsae adelanta las horas. Lo pueden seguir llamando a la vez en dos lugares: eso no lo arregla.
- El juez entero sigue sin diferencias.

## Necesita

- La 124. Toca `rules/` y `cases/`: lleva la etiqueta `cambia-reglas`, con el sí de Pacha de arriba.
