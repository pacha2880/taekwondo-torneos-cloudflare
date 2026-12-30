# 65. Los cambios de la pantalla en vivo, al momento

Operación: `stream_live_board`

## Lograr

Quien mira la pantalla recibe cada cambio sin pedir nada. El objeto guarda en memoria las conexiones abiertas y les escribe después de cada pedido, si algo cambió. Lo que se midió en Cloudflare está en `GROUPS.md`, «Grupo 6».

- Crear: `src/live_streams.ts`. Cada conexión recuerda la última foto que se le mandó y compara contra la nueva. Si alguien no terminó de leer lo anterior (`desiredSize` en 0), no se le acumula nada: al leer recibe lo último, de una vez.
- Mirar si algo cambió va en `src/api.ts`, después de **todo** pedido, también `health_check` y los rechazados. Sin nadie mirando, o si `total_changes()` sigue igual desde el último aviso, no hace nada: la hora sola puede cambiar el estado de la foto, y eso no se avisa (stream-32).
- **Si avisar falla, el pedido que guardó responde igual.** El error se registra y se avisa como los demás, y se cierran las conexiones: `EventSource` vuelve solo.
- **Volver a leer solo la llave que cambió.** Un round, un retiro, un llamado o una inspección tocan los combates de una llave y nunca los números de la cola. Que esas seis operaciones guarden con una función de `src/live_boards.ts` que hace el `transactionSync` y anota el combate, si antes de guardar la memoria estaba al día. La foto siguiente lee solo los combates de esa llave. Cualquier otro cambio sigue tirando todo. Sin esto, cada round lee unas 2.300 filas en lugar de unas 130.
- Los 15 segundos y los 30 minutos van con `setTimeout`: los casos adelantan ese reloj. A los 30 minutos se cierra sin un `: ping` de más.
- En `wrangler.jsonc`, dentro de `durable_objects`, suma `"code_update_strategy": { "mode": "immediate" }`. Sin eso, al publicar con gente mirando sigue el código viejo 5 minutos y el CI sale en rojo.
- Para mirar un stream a mano: `npm run dev` y `curl -N`.

## Leer

- Leer: `rules/live.md`
- Leer: `src/api.ts`
- Leer: `src/live_boards.ts`
- Leer: `src/live_access.ts`
- Leer: `src/alerts.ts`
- Leer: `src/operations/forfeit_match.ts`

Y `npm run contract -- stream_live_board`.

## Listo cuando

- `npm run cases` pasa entero: los casos del stream usan muchas operaciones.
- `npm run judge -- stream_live_board` pasa, y también `npm run judge -- stream_live_board get_live_board create_round_score forfeit_match undo_forfeit call_match_to_inspection undo_match_call set_match_inspection move_match_to_area`.
- En `test/`, propio: dos conexiones reciben lo mismo; una que se va deja de recibir, no deja ningún reloj y no rompe a la otra; una que no lee recibe solo lo último; y si leer la foto falla después de guardar un round, el round responde 201 y las conexiones se cierran.
- En `test/quota.test.ts` está medido que, con alguien mirando, cargar un round lee 250 filas o menos. Lo medido corrige «Pantalla en vivo» de `QUOTA.md`.

## Necesita

Las tareas 63 y 64.
