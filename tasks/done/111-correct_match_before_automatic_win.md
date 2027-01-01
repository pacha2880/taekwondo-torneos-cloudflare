# 111. Corregir una semifinal cuando la final se ganó sin pelear

## Lograr

Cierra gap-am. Pacha lo decidió el 2026-12-30: se puede corregir.

Ana le gana la semifinal a Beatriz, y como el otro lado de la final quedó vacío, Ana gana la final sin pelear. Si después se corrige la semifinal y la ganó Beatriz, hoy `create_match_correction` responde 409 `El combate siguiente ya se peleó: no se puede cambiar el ganador`. Nadie peleó esa final.

**La regla nueva:** si el combate siguiente se ganó sin pelear, automático (`WALKOVER` sin `forfeited_athlete_id`), el ganador nuevo ocupa el lugar del anterior y gana también ese combate, que sigue siendo `WALKOVER`. Si con eso avanzó a otro combate, ahí se aplica lo mismo, y así hasta uno pendiente o hasta la final. El 409 queda solo si alguno de ese camino se peleó: tiene rounds o terminó por un retiro. En ese caso no cambia nada.

**No cambia:** `undo_forfeit`. Deshacer un retiro cuando el siguiente se resolvió solo sigue dando 409 (`undo-06`): Pacha decidió solo sobre corregir.

En las 1.600 partidas ninguna corrección cae en este caso (contado el 2026-12-30): no hay que volver a grabar. Es distinto de la API anterior a propósito: sus casos llevan ★.

## Leer

- Leer: `rules/corrections.md`
- Leer: `src/operations/create_match_correction.ts`
- Leer: `src/match_progress.ts`

## Listo cuando

- `correct-30`, que hoy dice 409, dice que el ganador nuevo gana la final. Hay casos para: por puntos y por retiro; el lado azul; dos combates automáticos seguidos; uno automático y después uno pendiente; uno automático y después uno peleado, que da 409 y no cambia nada; y una corrección que no cambia el ganador.
- El podio y el ranking muestran el oro del ganador nuevo, y la pantalla en vivo avisa el cambio.
- La regla está en `rules/corrections.md`, y gap-am ya no está en `rules/gaps.md`.
- `npm run judge -- create_match_correction --all` sigue sin diferencias.

## Necesita

- Nada antes. Toca `rules/` y `cases/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
