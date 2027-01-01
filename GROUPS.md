# Grupos de operaciones

Las 84 operaciones que siguieron al piloto, en el orden en que se hicieron. Están todas publicadas: el resultado y lo que falta para reemplazar la API anterior están en `CONTRACT.md`. Cada grupo usa lo que dejaron los anteriores.

| Grupo | Operaciones | Estado |
|---|---|---|
| 1. Entrar y equipo | `login`, `read_current_user`, `list_team_users`, `create_team_user`, `update_team_user` | preparado |
| 2. Torneo y categorías | `list_tournaments`, `create_tournament`, `get_tournament`, `update_tournament`, `open_registration`, `close_registration`, `get_category_structure`, `update_category_structure`, `list_categories`, `get_category`, `list_category_registrants`, `list_eligible_athletes` | preparado |
| 3. Clubes y atletas | `list_clubs`, `create_club`, `get_club`, `update_club`, `create_athlete`, `list_athletes`, `get_athlete`, `update_athlete`, `list_eligible_categories` | preparado |
| 4. Inscripción y pesaje | `create_registration`, `list_registrations`, `update_registration_category`, `delete_registration`, `record_weigh_in`, `clear_weigh_in`, `allow_second_weigh_in`, `disqualify_for_weight` | preparado |
| 5. Áreas y colas | `list_areas`, `create_area`, `update_area`, `delete_area`, `assign_areas_to_categories`, `get_area_queue`, `reorder_area_queue`, `move_match_to_area` | preparado |
| 6. Llamado y pantalla en vivo | `get_match`, `call_match_to_inspection`, `undo_match_call`, `set_match_inspection`, `get_live_board`, `stream_live_board`, `list_athlete_matches`, `list_club_matches` | preparado |
| 7. Correcciones y exhibición | `create_match_correction`, `list_match_corrections`, `list_exhibition_candidates`, `create_exhibition_bracket`, `list_exhibition_brackets`, `get_exhibition_bracket`, `delete_exhibition_bracket` | preparado |
| 8. Poomsae y premiación | `record_score`, `mark_absence`, `clear_absence`, `create_poomsae_score_correction`, `list_poomsae_score_corrections`, `get_poomsae_ranking`, `list_awards`, `mark_award_delivered`, `unmark_award_delivered`, `get_scoresheet` | preparado |
| 9. Cierre y correos | `finish_tournament`, `list_outbox`, `retry_outbox`, y los correos de cierre | preparado |
| Alertas (tarea 49, antes del grupo 5) | `send_test_alert`, y el aviso de cada error 500 | preparado |
| 10. Cuentas de las familias | `read_my_account`, `list_my_athletes`, `create_my_athlete`, `read_my_athlete`, `update_my_athlete`, `list_my_athlete_eligible_categories`, `list_my_registrations`, `create_my_registration`, `delete_my_registration`, `list_accounts`, `update_account`, `link_athlete_to_account`, `unlink_athlete_from_account` | preparado |

## Lo que puede chocar con Cloudflare

No queda nada por averiguar: los diez grupos están preparados.

## Lo que ya se resolvió

**Grupo 1, contraseñas: scrypt, calculado dentro del Durable Object.** Quien usa la API no nota nada.

- Argon2 no está: la [página de `node:crypto`](https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/) dice que `argon2` no se admite, y no se suman dependencias. PBKDF2 tampoco sirve: Cloudflare corta en 100.000 vueltas y [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) pide 600.000.
- Scrypt con N 32768, r 8 y p 3 es una de las cinco combinaciones que OWASP da por iguales. Usa 32 MB de los 128 que tiene el objeto.
- Ninguna forma segura entra en los 10 ms de procesador que el plan gratis da a un [Worker](https://developers.cloudflare.com/workers/platform/limits/). La página de [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/limits/) da 30 s por pedido sin separar planes. Como no quedaba claro, se midió.

Medido el 2026-12-29 con un Worker de prueba en la cuenta pacha2881, ya borrado: 120 pedidos por lado, de a 6, con una contraseña cada uno. El procesador es la mediana de los pedidos que registró Cloudflare: 42 en el objeto y 96 en el Worker.

| Dónde se calcula | Respondieron bien | Procesador por pedido |
|---|---:|---:|
| En el Durable Object | 120 de 120 | 208 ms, y 313 el más lento |
| En el Worker | 97 de 120; los demás, 503 `exceededCpu` | 209 ms, y 426 el más lento |

Mientras calcula, el objeto no atiende otra cosa: unos 5 inicios de sesión por segundo lo ocuparían entero. Por eso `login` tiene un tope.

**Grupo 1, tope de `login`: el [Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) de Cloudflare, llamado desde la operación, dentro del Durable Object.** Lo caro es calcular la contraseña, no llegar al objeto, y así ninguna forma rara de escribir la ruta se lo salta. A cambio, un pedido rechazado igual cuenta como un pedido al objeto en el cupo.

- Son 30 por minuto porque en un coliseo todos salen por la misma conexión. Treinta contraseñas ocupan unos 6 segundos de cada minuto.
- La cuenta es aproximada, y con `period` solo se puede elegir 10 o 60 segundos.
- Medido el 2026-12-30 con un Worker de prueba en la cuenta pacha2881, ya borrado, con tope de 30: de 60 pedidos seguidos pasaron 31, igual en el objeto que en el Worker. Tras 65 segundos, de 90 pedidos de a 6 pasaron 18 en el objeto y 19 en el Worker. `CF-Connecting-IP` llega al objeto.

**Alertas: por HTTP a `pacha-hub`, desde el Durable Object.** El hub elige el canal de Telegram y junta las repetidas; la API no nombra ninguno de los dos. No hay una tabla de alertas: si falla la base tampoco se podría escribir, y los errores ya quedan 7 días en los [registros de Cloudflare](https://developers.cloudflare.com/workers/observability/logs/workers-logs/), aunque el hub se caiga.

- El hub está en la misma cuenta. La [documentación](https://developers.cloudflare.com/workers/runtime-apis/fetch/) pide `global_fetch_strictly_public` para llamar así a otro Worker.
- Medido el 2026-12-30 con dos Workers de prueba en la cuenta pacha2881, ya borrados: el objeto llegó al hub en 5 de 5 pedidos con ese ajuste y en 5 de 5 sin él. Se pone igual, porque es lo que está documentado.
- En la misma prueba, lo que quedó en marcha con `ctx.waitUntil` terminó 3 segundos después de responder, y un `console.error` del objeto apareció en `wrangler tail`.
- Queda guardado. Medido el 2027-01-01 con un Worker de prueba en la cuenta pacha2881, ya borrado, con el mismo `observability` y sin `wrangler tail` ni «Live» abiertos: el texto de un `console.error` del objeto se vio en el panel, en «Observability» de ese Worker, antes de 30 segundos y como `error`, y el buscador lo encuentra. Los 7 días son lo que dice Cloudflare; no se esperaron.
- En la misma prueba, de un `console.error(error)` con un `TypeError` se guardó solo la traza (en la prueba, una línea), sin el tipo ni el mensaje. Sus líneas son las del archivo publicado, no las de `src/`. Así registra la API un error 500: si el hub está caído, queda dónde falló, no qué falló.

**Grupo 6, pantalla en vivo: el Durable Object guarda en memoria las conexiones abiertas y les escribe cuando una operación cambia algo.** Quien usa la API no nota nada: mismos eventos, `: ping` cada 15 s y cierre a los 30 minutos.

Medido el 2026-12-30 con Workers de prueba en la cuenta pacha2881, ya borrados: 6 áreas, 200 combates pendientes y 600 conexiones a la vez, todas desde una computadora. Entraron las 600 sin errores. Un aviso chico tardó 0,6 s en llegar a la mitad y 2,6 s a la última; con el área entera, 29 KB, de 2 a 4 s y 9 s, en buena parte por la bajada de esa computadora. Cada cambio usó 11 ms de procesador.

- **Filas: volver a leer solo la llave que cambió.** En el ensayo, los 1.200 cambios de un día leyeron 2,5 % del cupo: unas 118 filas cada uno, contra unas 390 si se rehace el área y 2.300 a 4.200 la pantalla entera. El detalle está en `QUOTA.md`. Quien se conecta no lee filas si la pantalla ya está en memoria.
- **Un cambio que no dice qué llave tocó obliga a leer todo de nuevo.** Es lo correcto, pero caro: el grupo 7 dice la llave al corregir un combate; armar o borrar una exhibición lee todo de nuevo, y son pocas en el día. El grupo 8 dice que cargar una nota de poomsae o entregar un premio no cambia la pantalla.
- **Pedidos:** 600 personas durante 10 horas, reconectando cada 30 minutos, son 12.000: 12 % del cupo. Un aviso no gasta pedidos.
- **Duración:** se cobra por el objeto despierto, no por persona. `QUOTA.md` ya cuenta las 10 horas.
- **Al publicar con gente mirando, el objeto sigue 5 minutos con el código viejo.** El CI espera 30 segundos: saldría en rojo. La tarea de `stream_live_board` tiene que sumar `"code_update_strategy": { "mode": "immediate" }` dentro de `durable_objects`, en `wrangler.jsonc`. Probado: corta a todos, y a los 5 segundos responde el código nuevo ([documentación](https://developers.cloudflare.com/durable-objects/deployments/durable-objects-code-updates/)).
- **Puede cortarse antes de los 30 minutos.** De siete conexiones largas, una se cerró a los 5 y no se supo por qué. `EventSource` vuelve solo a los 3 s y recibe todo de nuevo.

**Grupo 9, correos de cierre: la [alarma](https://developers.cloudflare.com/durable-objects/api/alarms/) del Durable Object, puesta a la hora de la próxima vuelta.** Si no hay nada que hacer no hay alarma, y el objeto duerme.

- Hay una sola alarma por objeto: poner otra reemplaza la anterior, y no se repite sola. Si `alarm()` lanza un error, Cloudflare la repite hasta 6 veces y después la olvida. Por eso la vuelta atrapa sus errores y siempre deja puesta la próxima.
- Una vuelta puede correr dos veces. Cada correo se anota apenas sale, así que a lo sumo se repite uno.
- El plan gratis deja hacer [50 pedidos afuera](https://developers.cloudflare.com/workers/platform/limits/) por vuelta. Con 40 correos queda lugar para las alertas.
- Una vuelta puede durar [15 minutos](https://developers.cloudflare.com/durable-objects/platform/limits/). Cuarenta correos de 10 segundos son menos de 7, y al primero que no contesta se corta.
- Cada alarma cuenta como un pedido, y ponerla, como [una fila escrita](https://developers.cloudflare.com/durable-objects/platform/pricing/).
- No hizo falta probarla en Cloudflare: todo eso está documentado, y no depende de una medida como las contraseñas o la pantalla en vivo. En el ensayo local, una alarma de verdad sonó sola y armó los correos. Las cifras se leyeron el 2026-12-30 en una búsqueda limitada a ese dominio.

**Grupo 10, claves de Google: en el almacenamiento clave-valor del Durable Object, [`storage.kv`](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/), con una copia en memoria.** Quien usa la API no nota nada: valen una hora, como antes.

- Solo en memoria no alcanza: el objeto [se duerme a los 10 segundos sin pedidos](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/) y la olvida. Un día tranquilo, casi cada familia que entra esperaría a Google.
- `storage.kv` guarda en una tabla oculta de la misma base y se cobra [por filas](https://developers.cloudflare.com/durable-objects/platform/pricing/): una leída al despertar y una escrita por hora. No cambia `src/schema.sql`.
- La Cache API se descartó: la documentación no asegura que funcione en `workers.dev`.
- Google manda guardarlas lo que diga su `max-age`; el 2026-12-30 eran más de 6 horas. Una hora cumple.
- La firma RS256 se comprueba con [WebCrypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/), que admite `RSASSA-PKCS1-v1_5`. En el ensayo local, con el mismo motor que usa Cloudflare, funcionó con claves en formato JWK.
- Mientras se espera un `fetch` [entran otros pedidos](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/): tienen que esperar la misma respuesta.
- No hizo falta probarlo en Cloudflare: lo que podía chocar está documentado, y pedir algo afuera desde el objeto ya funciona con las alertas. Las cifras se leyeron el 2026-12-30 en una búsqueda limitada a ese dominio.
