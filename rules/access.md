# Acceso: quién puede hacer qué

El token va en la cabecera `Authorization: Bearer <token>`. La palabra `Bearer` vale en mayúsculas o minúsculas. Es un JWT firmado con HS256 y la clave `SECRET_KEY`.

Las familias entran con otro token, el de Firebase: qué pasa con él, en `/account` y en el resto de la API, está en `rules/family_access.md`.

## Datos del token

| Campo | Qué es |
|---|---|
| `sub` | nombre de usuario, obligatorio |
| `exp` | vencimiento, obligatorio |
| `iat` | cuándo se creó |
| `team` | `true` si es de un usuario de `team_users` |

Se aceptan 30 segundos de diferencia de reloj al mirar `exp` e `iat`.

## De quién es el token

1. Sin `team` y con `sub` igual a la variable `ADMIN_USERNAME`: es el administrador y puede todo. No tiene fila en la base.
2. En cualquier otro caso se busca `sub` en `team_users`. Tiene que existir y tener `is_active` en 1.
3. Sus roles se leen de `team_user_roles` en cada pedido. Los roles que traiga el token no se usan.

El rol `ADMIN` puede todo lo que puede cualquier otro rol.

## Respuestas

| Caso | Situación | Estado | `detail` |
|---|---|---|---|
| access-01 | Falta la cabecera | 401 | `No autenticado: falta el token de acceso` |
| access-02 | La cabecera no empieza con `Bearer` | 401 | igual |
| access-03 | Token vencido | 401 | `El token venció; inicia sesión de nuevo` |
| access-04 | Firma ajena | 401 | `Token inválido` |
| access-05 | Texto que no es un JWT | 401 | igual |
| access-06 | Falta `exp` o `sub` | 401 | igual |
| access-07 | Usuario que no existe | 401 | igual |
| access-08 | Usuario inactivo | 401 | igual |
| access-09 | Usuario válido sin el rol que hace falta | 403 | `No tienes permiso para esta acción` |
| access-10 | El token dice que es `admin` y en la base no lo es | 403 | igual |
| access-28 | Un token con `team` y el nombre del administrador, que no está en `team_users` | 401 | `Token inválido` |
| access-29 | Lo mismo, con un usuario de la mesa que se llama como el administrador: solo puede lo de su rol | 403 | `No tienes permiso para esta acción` |
| access-11 | Token vencido hace 20 segundos | vale | |
| access-24 | Token vencido hace 40 segundos | 401 | `El token venció; inicia sesión de nuevo` |
| access-22 | Vencido y además con firma ajena: primero se mira la firma | 401 | `Token inválido` |
| access-23 | `iat` más de 30 segundos en el futuro; sin `iat` vale | 401 | `Token inválido` |
| access-21 | `Bearer` sin nada detrás, también donde el token es opcional | 401 | `Token inválido` |
| access-12 | Un usuario del equipo con rol `ADMIN` carga un round | vale | |
| access-13 | La mesa intenta iniciar el torneo | 403 | `No tienes permiso para esta acción` |

Todo 401 lleva la cabecera `WWW-Authenticate: Bearer`.

| Caso | Situación | Resultado |
|---|---|---|
| access-30 | Falta el token | 401 con la cabecera |
| access-31 | Token inválido donde es opcional | 401 con la cabecera |

## Permiso de cada operación

| Operación | Quién |
|---|---|
| `start_tournament` | `ADMIN` |
| `create_round_score`, `forfeit_match`, `undo_forfeit`, `call_match_to_inspection`, `undo_match_call` | `CONTROL_TABLE` o `ADMIN` |
| `get_bracket` | cualquiera; el token es opcional |
| `list_tournament_podiums`, `get_tournament_ranking` | cualquiera; el token se ignora aunque sea inválido |
| `login` | cualquiera; el token se ignora |
| `read_current_user` | cualquier usuario, con cualquier rol |
| `list_team_users`, `create_team_user`, `update_team_user` | `ADMIN` |
| `create_tournament`, `update_tournament`, `open_registration`, `close_registration`, `update_category_structure`, `list_eligible_athletes` | `ADMIN` |
| `list_tournaments`, `get_tournament`, `get_category_structure`, `list_categories`, `get_category`, `list_category_registrants` | cualquiera; el token es opcional |
| `list_clubs`, `get_club` | cualquiera; el token se ignora aunque sea inválido |
| `create_club`, `update_club`, `create_athlete`, `list_athletes`, `get_athlete`, `update_athlete`, `list_eligible_categories` | `ADMIN` |
| `create_registration`, `update_registration_category`, `delete_registration` | `ADMIN` |
| `send_test_alert` | `ADMIN` |
| `finish_tournament`, `list_outbox`, `retry_outbox` | `ADMIN` |
| `create_area`, `update_area`, `delete_area`, `assign_areas_to_categories`, `reorder_area_queue`, `move_match_to_area` | `ADMIN` |
| `list_areas`, `get_area_queue`, `get_live_board`, `stream_live_board`, `list_athlete_matches`, `list_club_matches` | cualquiera; el token es opcional |
| `set_match_inspection` | `INSPECTOR` o `ADMIN` |
| `get_match` | cualquiera; el token se ignora aunque sea inválido |
| `create_match_correction`, `list_match_corrections`, `list_exhibition_candidates`, `create_exhibition_bracket`, `delete_exhibition_bracket` | `ADMIN` |
| `list_exhibition_brackets`, `get_exhibition_bracket` | cualquiera; el token es opcional |
| `record_score`, `mark_absence`, `clear_absence` | `CONTROL_TABLE` o `ADMIN` |
| `create_poomsae_score_correction`, `list_poomsae_score_corrections` | `ADMIN` |
| `get_poomsae_ranking` | cualquiera; el token es opcional |
| `list_awards`, `mark_award_delivered`, `unmark_award_delivered` | `AWARDS` o `ADMIN` |
| `get_scoresheet` | `CONTROL_TABLE`, `AWARDS` o `ADMIN` |
| `list_accounts`, `update_account`, `link_athlete_to_account`, `unlink_athlete_from_account` | `ADMIN` |
| `read_my_account`, `list_my_athletes`, `create_my_athlete`, `read_my_athlete`, `update_my_athlete`, `list_my_athlete_eligible_categories`, `list_my_registrations`, `create_my_registration`, `delete_my_registration` | una familia, con su token (`rules/family_access.md`) |
| `list_registrations`, `record_weigh_in`, `clear_weigh_in`, `allow_second_weigh_in`, `disqualify_for_weight` | `WEIGH_IN` o `ADMIN` |

| Caso | Situación | Resultado |
|---|---|---|
| access-14 | Token opcional, pero vencido o inválido | el mismo 401 |
| access-20 | Token opcional y una cabecera que no empieza con `Bearer` | como si no enviara token |
| access-15 | Podio con un token inválido | 200 |

## Torneos en preparación

Un torneo con `status` `DRAFT` responde como si no existiera a quien no es `ADMIN`. Las operaciones de inscripción y pesaje son la excepción: el pesaje ve sus inscripciones y, si intenta pesar, recibe el 409 de `rules/weigh_in.md`. Las de `rules/awards.md` y las que guardan en `rules/poomsae.md` también responden su 409.

| Caso | Situación | Resultado |
|---|---|---|
| access-16 | Llave de un torneo en preparación, sin token | 404 `Categoría no encontrada` |
| access-17 | Lo mismo con un usuario sin rol `ADMIN` | 404 `Categoría no encontrada` |
| access-18 | Lo mismo con un `ADMIN` | la ve: aquí, 404 `Esta categoría todavía no tiene una llave` |
| access-19 | Podio o ranking, también con `ADMIN` | 404 `Torneo no encontrado` |

## Privacidad

Hay menores. Sin token nunca salen CI, fecha de nacimiento, peso ni estatura. Tampoco van en los registros ni en los mensajes de error.

| Caso | Situación, sin token | Resultado |
|---|---|---|
| access-25 | Llave | ninguno de los cuatro datos |
| access-26 | Podio | ninguno |
| access-27 | Ranking | ninguno |
