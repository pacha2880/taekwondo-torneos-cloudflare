# Grupos de operaciones que faltan

Las 84 operaciones que quedan después del piloto, en el orden en que se hacen. Cada grupo usa lo que dejaron los anteriores.

| Grupo | Operaciones | Estado |
|---|---|---|
| 1. Entrar y equipo | `login`, `read_current_user`, `list_team_users`, `create_team_user`, `update_team_user` | preparado |
| 2. Torneo y categorías | `list_tournaments`, `create_tournament`, `get_tournament`, `update_tournament`, `open_registration`, `close_registration`, `get_category_structure`, `update_category_structure`, `list_categories`, `get_category`, `list_category_registrants`, `list_eligible_athletes` | preparado |
| 3. Clubes y atletas | `list_clubs`, `create_club`, `get_club`, `update_club`, `create_athlete`, `list_athletes`, `get_athlete`, `update_athlete`, `list_eligible_categories` | preparado |
| 4. Inscripción y pesaje | `create_registration`, `list_registrations`, `update_registration_category`, `delete_registration`, `record_weigh_in`, `clear_weigh_in`, `allow_second_weigh_in`, `disqualify_for_weight` | preparado |
| 5. Áreas y colas | `list_areas`, `create_area`, `update_area`, `delete_area`, `assign_areas_to_categories`, `get_area_queue`, `reorder_area_queue`, `move_match_to_area` | sin preparar |
| 6. Llamado y pantalla en vivo | `get_match`, `call_match_to_inspection`, `undo_match_call`, `set_match_inspection`, `get_live_board`, `stream_live_board`, `list_athlete_matches`, `list_club_matches` | sin preparar |
| 7. Correcciones y exhibición | `create_match_correction`, `list_match_corrections`, `list_exhibition_candidates`, `create_exhibition_bracket`, `list_exhibition_brackets`, `get_exhibition_bracket`, `delete_exhibition_bracket` | sin preparar |
| 8. Poomsae y premiación | `record_score`, `mark_absence`, `clear_absence`, `create_poomsae_score_correction`, `list_poomsae_score_corrections`, `get_poomsae_ranking`, `list_awards`, `mark_award_delivered`, `unmark_award_delivered`, `get_scoresheet` | sin preparar |
| 9. Cierre y correos | `finish_tournament`, `list_outbox`, `retry_outbox` | sin preparar |
| Alertas (tarea 49, antes del grupo 5) | `send_test_alert`, y el aviso de cada error 500 | preparado |
| 10. Cuentas de las familias | `read_my_account`, `list_my_athletes`, `create_my_athlete`, `read_my_athlete`, `update_my_athlete`, `list_my_athlete_eligible_categories`, `list_my_registrations`, `create_my_registration`, `delete_my_registration`, `list_accounts`, `update_account`, `link_athlete_to_account`, `unlink_athlete_from_account` | sin preparar |

## Lo que puede chocar con Cloudflare

Se resuelve al preparar el grupo, con la documentación oficial a la vista y una prueba corta, antes de escribir sus reglas.

| Grupo | La API anterior | Qué averiguar |
|---|---|---|
| 9 | un vigilante revisa cada 60 s qué correos de cierre salen | cómo despertar solo cuando hace falta |
| 10 | valida tokens de Google con claves que cambian | dónde se guardan esas claves para no pedirlas en cada pedido |

## Lo que ningún contrato dice

El grupo 9 trae además dos alertas de la API anterior, que el juez no ve porque solo compara respuestas y datos guardados. Sus filas van en `rules/alerts.md` y salen como la de un error 500, sin el correo, el nombre ni el texto de nadie:

- **El servicio de correos rechaza la clave.** El correo queda retenido.
- **Un correo de cierre agota sus intentos.** Un administrador puede reintentarlo.

Un intento que falla y se va a repetir solo se registra: no pide hacer nada.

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
- En la misma prueba, lo que quedó en marcha con `ctx.waitUntil` terminó 3 segundos después de responder, y un `console.error` del objeto apareció en `wrangler tail`. No se miró si queda guardado los 7 días.

**Grupo 6, pantalla en vivo: el Durable Object guarda en memoria las conexiones abiertas y les escribe cuando una operación cambia algo.** No hay que mirar la base cada 0,2 s. Quien usa la API no nota nada: mismos eventos, `: ping` cada 15 s y cierre a los 30 minutos.

Medido el 2026-12-30 con Workers de prueba en la cuenta pacha2881, ya borrados: 6 áreas, 200 combates pendientes y datos inventados. Las conexiones salieron todas de una computadora.

| Qué se midió | Resultado |
|---|---|
| 600 conexiones a la vez | entraron las 600, sin un error |
| Cuánto tarda en llegar un aviso chico a las 600 | 0,6 s la mitad; 2,6 s la última |
| Lo mismo con el área entera, 29 KB | de 2 a 4 s la mitad; 9 s la última. Buena parte es la bajada de esa única computadora |
| Procesador del objeto por cambio | 11 ms; 34 el más lento |
| Alguien cierra la página | el objeto lo nota en menos de 2 s, y sin nadie mirando se duerme |

- **Filas: rehacer solo el área que cambió.** Lee unas 390; la pantalla entera, 2.205. Con 1.200 cambios en el día son 9 % del cupo contra 53 %. Es el peor caso, con las colas llenas todo el día, y sumado al 39,3 % de `QUOTA.md` queda en 48 %. Al preparar el grupo hay que medirlo con el código de ensayo.
- **Quien se conecta no lee filas** si la pantalla ya está en memoria. Se arma entera cuando el objeto despierta.
- **Pedidos:** una conexión gasta uno al abrirse, no por aviso. 600 personas durante 10 horas, reconectando cada 30 minutos, son 12.000: 12 % del cupo.
- **Duración:** se cobra por el objeto despierto, no por persona. `QUOTA.md` ya lo cuenta despierto las 10 horas.
- **Al publicar con gente mirando, el objeto sigue con el código viejo 5 minutos**, y ahí corta a todos. El CI espera 30 segundos a que respondan las operaciones nuevas: saldría en rojo. La tarea de `stream_live_board` tiene que sumar `"code_update_strategy": { "mode": "immediate" }` dentro de `durable_objects`, en `wrangler.jsonc`. Probado: corta a todos enseguida, y a los 5 segundos ya responde el código nuevo. Está en la [documentación](https://developers.cloudflare.com/durable-objects/deployments/durable-objects-code-updates/).
- **Cloudflare puede cortar antes de los 30 minutos.** De las conexiones largas, una se cerró a los 5 minutos y no se supo por qué; las otras seis llegaron a los 30, dos de ellas sin que entrara ningún otro pedido. `EventSource` vuelve solo a los 3 s y recibe todo de nuevo.
