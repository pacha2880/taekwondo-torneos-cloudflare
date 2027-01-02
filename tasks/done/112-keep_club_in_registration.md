# 112. Cada inscripción guarda su club

## Lograr

Cierra gap-bg. Hoy todo el torneo usa el club actual del atleta: si se lo cambian, también cambia el ranking de un torneo ya finalizado. Lo vio Pacha y aprobó esta regla el 2026-12-30.

Cada inscripción guarda el club con el que compite el atleta. Todo lo del torneo usa ese: el sorteo, las llaves de exhibición, los combates y colas con sus clubes, `list_club_matches`, la pantalla en vivo, la lista de inscritos, los podios, la premiación, la clasificación de poomsae y el ranking.

Cuando cambia el club del atleta, sus inscripciones cambian según el torneo de cada una:

| El torneo está en | Lo cambia la familia | Lo cambia un administrador |
|---|---|---|
| `REGISTRATION_OPEN` | cambia | cambia |
| `WEIGH_IN` o `IN_PROGRESS` | conserva el anterior | cambia |
| `FINISHED` | conserva el anterior | conserva el anterior |

- El estado es el de ahora (`currentStatus`), no el guardado: vencida la fecha límite ya es pesaje.
- Nadie recibe un error nuevo: el atleta siempre cambia de club. La familia es `update_my_athlete`; el administrador, `update_athlete`.
- Al inscribir se guarda el club actual. Si el atleta ya tiene otra inscripción en ese torneo, el de esa: en un torneo compite por un solo club.
- Si un club cambia de nombre, todos los torneos muestran el nuevo, como hoy.
- Las respuestas conservan su forma. En las de inscripción, `athlete` sigue siendo el atleta con su club actual.

## La base publicada

`src/database.ts` aplica cada `.sql` una sola vez, así que la columna nueva no llega sola. El cambio va aparte, se hace una sola vez y llena las inscripciones que ya existen con el club actual de su atleta. Los disparadores de `src/calculated_results.sql` borran los resultados cuando cambia el club de una inscripción, y ya no cuando cambia el del atleta: en la base publicada hay que reemplazarlos también. Se prueba partiendo de una base con las tablas de antes y datos.

## El juez

Contado el 2026-12-30 en las 1.600 partidas, cambios de club que con la regla nueva dan otro resultado:

| Cambio | Inscripciones | Partidas |
|---|---:|---:|
| Un administrador, torneo finalizado | 5 | 4 |
| Una familia, torneo en curso | 4 | 4 |

Pueden ser más: ese conteo miró el estado guardado, y una familia puede haberlo cambiado con la fecha límite ya vencida.

Haz el mismo cambio en `dev` de la API anterior, con su migración, y vuelve a grabar `people` y `account`. Las demás clases no tienen la columna, y sin ella el juez no puede cargar sus inscripciones: que la complete con el club del atleta en ese momento. En ellas ningún atleta inscrito cambia de club, así que es el mismo dato; compruébalo antes. No saltes partidas.

## Leer

- Leer: `rules/my_athletes.md`
- Leer: `src/athlete_update.ts`
- Leer: `src/enrollment.ts`
- Leer: `src/database.ts`
- Leer: `judge/tables.ts`

Para encontrar dónde se lee el club: `grep -rn club_id src`.

## Listo cuando

- Cada celda de la tabla tiene su caso, primero en rojo, y también: inscrito en dos torneos con distinto estado, dos inscripciones en el mismo torneo, una segunda inscripción después del cambio, y el instante exacto de la fecha límite.
- Con un torneo finalizado, cambiar el club no mueve el ranking, los podios ni las llaves. En curso, un administrador sí los mueve.
- `editathlete-19` sigue igual. gap-bg ya no está en `rules/gaps.md`: la regla está en `rules/registrations.md`.
- La prueba de la base de antes pasa, y `npm run judge -- --all` también.
- `QUOTA.md` sigue siendo cierto: el ranking no lee más filas que antes.

## Necesita

- La tarea 109: graba de nuevo las mismas partidas.
- El repo `taekwondo-tournament-manager`. Toca `rules/`, `cases/`, `judge/` y la base: lleva la etiqueta `cambia-reglas`, con el sí de Pacha de arriba.
- Hacerla antes del primer torneo de verdad: después no se sabría con qué club compitió cada uno.
