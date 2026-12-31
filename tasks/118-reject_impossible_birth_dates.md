# 118. Rechazar fechas de nacimiento imposibles

## Lograr

Cierra la parte de la fecha de gap-q; la del peso está en la 109. Pacha lo decidió el 2026-12-31.

Hoy se acepta cualquier fecha que exista. Con 1915 en vez de 2015, el atleta entra en la última división; con 2051 queda guardado, no encaja en ninguna categoría y nadie dice por qué.

**La regla nueva,** para `birth_date` en `create_athlete`, `update_athlete`, `create_my_athlete` y `update_my_athlete`:

| Qué llega | 422 `value_error`, con `ctx` `{"error": {}}` |
|---|---|
| Un día después de hoy | `La fecha de nacimiento no puede ser futura` |
| Más de 100 años antes de hoy | `La fecha de nacimiento es de hace más de 100 años: revisa el año` |

Hoy mismo y 100 años justos se aceptan. «Hoy» es el día en Bolivia, UTC-4 todo el año: a las 21:00 de allá, en UTC ya es mañana. Se mira junto con los demás campos, después de comprobar que es una fecha.

**Privacidad:** los textos no repiten la fecha, y no va a ningún registro. Los `input` del 422 siguen como en los demás campos.

**No cambia:** lo que ya está guardado. Editar un atleta sin enviar `birth_date` no la mira.

## El juez

Ninguna partida grabada tiene una fecha así: 747 altas y ediciones aceptadas, contadas el 2026-12-31. No hay que volver a grabar ni cambiar la API anterior; los casos nuevos van con ★.

## Leer

- Leer: `rules/athletes.md`
- Leer: `src/athletes.ts`
- Leer: `src/validation.ts`

De `rules/dates_and_numbers.md`, la parte de los días.

## Listo cuando

- Hay casos, primero en rojo, para: hoy; mañana; 100 años justos; un día más; las 21:00 en Bolivia, con la fecha de ese día y la del siguiente; una fecha mala junto con otro campo malo; y editar otro dato de un atleta que tiene guardada una fecha imposible. Las cuatro operaciones rechazan una fecha futura.
- La regla está en `rules/athletes.md`. gap-q ya no habla de la fecha; si la 109 ya sacó el peso, se borra.
- El juez pasa entero sin tocar las partidas.

## Necesita

Nada. Toca `rules/` y `cases/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
