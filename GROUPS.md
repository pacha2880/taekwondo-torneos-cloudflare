# Grupos de operaciones que faltan

Las 84 operaciones que quedan después del piloto, en el orden en que se hacen. Cada grupo usa lo que dejaron los anteriores.

| Grupo | Operaciones | Estado |
|---|---|---|
| 1. Entrar y equipo | `login`, `read_current_user`, `list_team_users`, `create_team_user`, `update_team_user` | sin preparar |
| 2. Torneo y categorías | `list_tournaments`, `create_tournament`, `get_tournament`, `update_tournament`, `open_registration`, `close_registration`, `get_category_structure`, `update_category_structure`, `list_categories`, `get_category`, `list_category_registrants`, `list_eligible_athletes` | sin preparar |
| 3. Clubes y atletas | `list_clubs`, `create_club`, `get_club`, `update_club`, `create_athlete`, `list_athletes`, `get_athlete`, `update_athlete`, `list_eligible_categories` | sin preparar |
| 4. Inscripción y pesaje | `create_registration`, `list_registrations`, `update_registration_category`, `delete_registration`, `record_weigh_in`, `clear_weigh_in`, `allow_second_weigh_in`, `disqualify_for_weight` | sin preparar |
| 5. Áreas y colas | `list_areas`, `create_area`, `update_area`, `delete_area`, `assign_areas_to_categories`, `get_area_queue`, `reorder_area_queue`, `move_match_to_area` | sin preparar |
| 6. Llamado y pantalla en vivo | `get_match`, `call_match_to_inspection`, `undo_match_call`, `set_match_inspection`, `get_live_board`, `stream_live_board`, `list_athlete_matches`, `list_club_matches` | sin preparar |
| 7. Correcciones y exhibición | `create_match_correction`, `list_match_corrections`, `list_exhibition_candidates`, `create_exhibition_bracket`, `list_exhibition_brackets`, `get_exhibition_bracket`, `delete_exhibition_bracket` | sin preparar |
| 8. Poomsae y premiación | `record_score`, `mark_absence`, `clear_absence`, `create_poomsae_score_correction`, `list_poomsae_score_corrections`, `get_poomsae_ranking`, `list_awards`, `mark_award_delivered`, `unmark_award_delivered`, `get_scoresheet` | sin preparar |
| 9. Cierre y correos | `finish_tournament`, `list_outbox`, `retry_outbox`, `send_test_alert` | sin preparar |
| 10. Cuentas de las familias | `read_my_account`, `list_my_athletes`, `create_my_athlete`, `read_my_athlete`, `update_my_athlete`, `list_my_athlete_eligible_categories`, `list_my_registrations`, `create_my_registration`, `delete_my_registration`, `list_accounts`, `update_account`, `link_athlete_to_account`, `unlink_athlete_from_account` | sin preparar |

## Lo que puede chocar con Cloudflare

Se resuelve al preparar el grupo, con la documentación oficial a la vista y una prueba corta, antes de escribir sus reglas.

| Grupo | La API anterior | Qué averiguar |
|---|---|---|
| 1 | guarda las claves con argon2 | si entra en el tiempo de procesador del plan gratis; si no, qué otra forma segura entra |
| 6 | la pantalla en vivo mira la base cada 0,2 s y mantiene la conexión hasta 30 minutos | cómo avisar solo cuando algo cambia, y cuánto cupo gasta cada persona mirando |
| 9 | un vigilante revisa cada 60 s qué correos de cierre salen | cómo despertar solo cuando hace falta |
| 10 | valida tokens de Google con claves que cambian | dónde se guardan esas claves para no pedirlas en cada pedido |
