# El contrato entero

Las 92 operaciones del contrato están escritas y publicadas, y juntas hacen lo mismo que la API anterior: **1.600 torneos grabados, 105.052 pasos comparados, cero diferencias**. Medido el 2026-12-30 sobre el commit `dfe5260`, y otra vez el 2027-01-01 al grabar de nuevo las clases `people`, `account` y `registration` con las reglas del peso, los clubes y el CI, y ese mismo día `people` y `account` con el club de cada inscripción, y `award` con el único inscrito de poomsae que no llega al mínimo. La API anterior es la rama `dev` de `taekwondo-tournament-manager`, en el commit `1ea5f20`.

Todavía no se puede cambiar una por otra: falta lo que dice «Qué falta para reemplazar la API anterior».

## Qué se comparó

| Comando | Resultado | Tiempo |
|---|---|---:|
| `npm run cases` | 2.293 casos pasan | 42 s |
| `npm run judge -- --all`, en cuatro partes a la vez | 1.600 partidas pasan | 2 min 12 s |

En cada paso el juez compara la respuesta y lo que quedó guardado. Los pasos se contaron aparte, leyendo los archivos, y coinciden con los que contó el juez en cada operación.

**Partidas nuevas:** además se grabaron 395 torneos con números que nadie había usado, de las once clases, y se jugaron 27.851 pasos: cero diferencias. No se subieron, porque prueban lo mismo.

**El contrato:** se comparó `contract/openapi.json` con el que da hoy la API anterior. Hay dos diferencias, las dos agregadas: `login` puede responder 400 y 429. Después se corrigió, en la descripción general, lo que hablaba del servidor anterior (2027-01-01).

**Los ★:** los 2.229 casos se corrieron también contra la API anterior. No coinciden 62: 48 llevan ★ y los otros 14 son de alertas, que `check_cases.py` no sabe configurar allá. No apareció ninguna diferencia sin anotar. Dos ★, `alert-05` y `closing-31`, salen iguales porque lo que cambia ahí es la configuración o cuántas alertas salen, y ese script no lo mira.

## Qué falló

Nada en la API. No hubo que tocar `src/`. Para comprobar que un error sí se nota, se metieron tres, cada uno en su copia:

| Error | Casos | Juez |
|---|---|---|
| `set_match_inspection` da por listo un combate con un solo lado inspeccionado | `inspect-01` y 6 más | exhibition-000001, paso 34 |
| `mark_award_delivered` deja entregar a la mesa de control y no a premiación | `deliver-01` y 15 más | award-000000, paso 3 |
| `create_match_correction` toma al ganador como quien se retiró | `correct-23` y 5 más | award-000002, paso 80 |

## Pasos de cada operación

| Operación | Partidas | Pasos | Aceptados | Rechazados |
|---|---:|---:|---:|---:|
| `login` | 60 | 299 | 151 | 148 |
| `read_current_user` | 87 | 328 | 131 | 197 |
| `list_clubs` | 77 | 182 | 182 | 0 |
| `create_club` | 60 | 259 | 136 | 123 |
| `get_club` | 60 | 203 | 166 | 37 |
| `update_club` | 60 | 251 | 164 | 87 |
| `create_athlete` | 60 | 588 | 259 | 329 |
| `list_athletes` | 83 | 413 | 360 | 53 |
| `get_athlete` | 60 | 186 | 163 | 23 |
| `update_athlete` | 60 | 1.405 | 859 | 546 |
| `list_eligible_categories` | 60 | 300 | 226 | 74 |
| `list_tournaments` | 60 | 178 | 173 | 5 |
| `create_tournament` | 60 | 209 | 60 | 149 |
| `get_tournament` | 80 | 282 | 230 | 52 |
| `update_tournament` | 119 | 940 | 405 | 535 |
| `list_tournament_podiums` | 1.161 | 7.231 | 3.051 | 4.180 |
| `get_tournament_ranking` | 1.372 | 7.428 | 3.248 | 4.180 |
| `open_registration` | 105 | 223 | 81 | 142 |
| `close_registration` | 104 | 240 | 63 | 177 |
| `start_tournament` | 1.060 | 8.349 | 1.060 | 7.289 |
| `finish_tournament` | 60 | 439 | 48 | 391 |
| `list_categories` | 120 | 549 | 401 | 148 |
| `get_category` | 60 | 138 | 104 | 34 |
| `list_category_registrants` | 85 | 321 | 164 | 157 |
| `list_eligible_athletes` | 60 | 223 | 187 | 36 |
| `get_category_structure` | 60 | 194 | 150 | 44 |
| `update_category_structure` | 60 | 640 | 250 | 390 |
| `create_registration` | 60 | 791 | 154 | 637 |
| `list_registrations` | 120 | 455 | 414 | 41 |
| `update_registration_category` | 60 | 841 | 336 | 505 |
| `delete_registration` | 60 | 224 | 154 | 70 |
| `record_weigh_in` | 60 | 1.437 | 741 | 696 |
| `clear_weigh_in` | 60 | 261 | 118 | 143 |
| `allow_second_weigh_in` | 60 | 448 | 93 | 355 |
| `disqualify_for_weight` | 59 | 304 | 41 | 263 |
| `get_bracket` | 1.060 | 9.613 | 4.964 | 4.649 |
| `list_exhibition_candidates` | 60 | 234 | 135 | 99 |
| `create_exhibition_bracket` | 99 | 754 | 225 | 529 |
| `list_exhibition_brackets` | 60 | 276 | 239 | 37 |
| `get_exhibition_bracket` | 59 | 298 | 166 | 132 |
| `delete_exhibition_bracket` | 59 | 308 | 39 | 269 |
| `get_match` | 102 | 379 | 290 | 89 |
| `create_round_score` | 1.318 | 23.025 | 20.088 | 2.937 |
| `forfeit_match` | 1.247 | 7.650 | 4.714 | 2.936 |
| `undo_forfeit` | 1.141 | 4.629 | 1.130 | 3.499 |
| `create_match_correction` | 114 | 1.064 | 190 | 874 |
| `list_match_corrections` | 59 | 299 | 252 | 47 |
| `call_match_to_inspection` | 111 | 660 | 286 | 374 |
| `undo_match_call` | 60 | 230 | 87 | 143 |
| `set_match_inspection` | 111 | 870 | 333 | 537 |
| `list_areas` | 60 | 253 | 223 | 30 |
| `create_area` | 141 | 459 | 263 | 196 |
| `update_area` | 101 | 415 | 253 | 162 |
| `delete_area` | 132 | 379 | 291 | 88 |
| `assign_areas_to_categories` | 98 | 611 | 443 | 168 |
| `get_area_queue` | 106 | 685 | 558 | 127 |
| `reorder_area_queue` | 98 | 472 | 300 | 172 |
| `move_match_to_area` | 131 | 507 | 349 | 158 |
| `get_live_board` | 141 | 539 | 417 | 122 |
| `stream_live_board` | 60 | 255 | 154 | 101 |
| `list_athlete_matches` | 60 | 330 | 308 | 22 |
| `list_club_matches` | 60 | 277 | 217 | 60 |
| `list_team_users` | 60 | 345 | 251 | 94 |
| `create_team_user` | 60 | 358 | 120 | 238 |
| `update_team_user` | 60 | 860 | 631 | 229 |
| `list_awards` | 60 | 569 | 421 | 148 |
| `mark_award_delivered` | 60 | 546 | 188 | 358 |
| `unmark_award_delivered` | 59 | 219 | 116 | 103 |
| `get_scoresheet` | 60 | 432 | 275 | 157 |
| `read_my_account` | 60 | 282 | 238 | 44 |
| `list_my_athletes` | 60 | 271 | 225 | 46 |
| `create_my_athlete` | 60 | 428 | 234 | 194 |
| `read_my_athlete` | 60 | 272 | 183 | 89 |
| `update_my_athlete` | 60 | 901 | 417 | 484 |
| `list_my_athlete_eligible_categories` | 60 | 242 | 139 | 103 |
| `list_my_registrations` | 60 | 262 | 190 | 72 |
| `create_my_registration` | 60 | 648 | 104 | 544 |
| `delete_my_registration` | 60 | 323 | 125 | 198 |
| `list_accounts` | 60 | 232 | 183 | 49 |
| `update_account` | 60 | 143 | 78 | 65 |
| `link_athlete_to_account` | 60 | 230 | 141 | 89 |
| `unlink_athlete_from_account` | 60 | 210 | 190 | 20 |
| `list_outbox` | 60 | 615 | 549 | 66 |
| `retry_outbox` | 60 | 497 | 360 | 137 |
| `record_score` | 119 | 1.346 | 672 | 674 |
| `mark_absence` | 94 | 363 | 158 | 205 |
| `clear_absence` | 51 | 129 | 98 | 31 |
| `create_poomsae_score_correction` | 60 | 443 | 112 | 331 |
| `list_poomsae_score_corrections` | 53 | 140 | 121 | 19 |
| `get_poomsae_ranking` | 60 | 321 | 232 | 89 |
| Vueltas de los correos de cierre | 60 | 1.175 | | |
| **Total** | **1.600** | **105.052** | **58.263** | **45.614** |

`health_check` y `send_test_alert` no están en las grabaciones. Las prueban sus casos, y la primera también el CI en producción.

## El cupo de un día de torneo con todo

**Filas leídas: 44,1 % del cupo gratis.** Es el más usado. Nada se midió de nuevo: son las cifras de `QUOTA.md`, sumadas. Las cantidades son supuestos.

| Qué | Cuánto | Filas leídas |
|---|---|---:|
| La tabla de `QUOTA.md`: llaves, podios, ranking, rounds y despertar. Son sus 1.898.969 filas y 3.600 más, una por despertar, con un solo torneo guardado | 600 teléfonos | 1.902.569 |
| Pantalla en vivo, con llamado e inspección | 200 combates | 127.236 |
| Cambios que obligan a leer toda la pantalla de nuevo | 20 | 81.440 |
| Entregar premios, y ver la lista | 300 y 10 veces | 65.000 |
| Corregir combates, y armar exhibiciones | 20 y 5 | 23.685 |
| Pesar, y cargar puntajes de poomsae | 300 y 30 | 6.930 |
| **Total** | | **2.206.860** |

- **No incluye lo público que nadie sabe cuánto se va a pedir.** Si cada uno de los 600 teléfonos pide una vez las categorías y una vez la cola de un área, son 358.800 filas más: 51,3 %. Pasa la meta del 50 %, no el cupo. Depende de cuántas veces las pida el frontend.
- **Pedidos:** unos 24.000, 24 % del cupo: los 10.761 de la tabla, 12.000 de la pantalla en vivo y algo más de 1.000 de los demás.
- **Duración:** 35,4 %, igual que antes: cuenta el objeto despierto las 10 horas.
- **Filas escritas:** 5,3 % medido, sin el llamado, los premios ni el pesaje, que escriben pocas filas cada uno.
- El cupo es de la cuenta de Cloudflare, no de este Worker.

## Qué falta para reemplazar la API anterior

### Para Pacha

1. **Que el frontend pruebe esta API.** Llama a la API desde su servidor: alcanza con cambiar su variable `API_URL`. `CORS_ORIGINS` ya admite solo su dirección.
2. **Que el frontend le muestre a la familia que su atleta ya está inscrito.** Reemplaza a los correos de cierre, que están apagados a propósito (`OPERATIONS.md`). Los datos salen de `list_my_registrations`, con `tournament_id` y el token de la familia: `athlete.name` y `category.name`, listo para mostrar. El nombre del torneo no viene ahí: sale de `get_tournament`, que es pública, con `category.tournament_id`.
3. **Quitar `TEST_DATA` de `wrangler.jsonc` antes del primer torneo real.** Mientras esté, el botón «Reiniciar los datos» puede borrar todo lo publicado.
4. **Los vacíos** de `rules/gaps.md`: la API nueva copia lo que hacía la anterior. Ninguno impide el cambio.

### Lo que va a notar quien usa la API

- **La dirección cambia**, y todas las sesiones se cierran: cada API firma sus tokens con su propia clave.
- **Se parece a `dev`, no a lo publicado.** El `main` de la API anterior es del 2026-12-01 y no tiene áreas, equipo, poomsae ni familias. Un frontend hecho contra `main` tiene que revisar antes la parte `[Unreleased]` del `CHANGELOG.md` de aquel repo.
- **`login` tiene un tope** de 30 intentos por minuto y conexión: 429. La anterior no lo tenía.
- **Un pedido de más de 1 MB** se rechaza con 413.
- **Un formulario de `login` mal armado** responde 400, o 422 si los datos llegan como archivos.
- **Guardar a un atleta sin CI pide declararlo** con el campo nuevo `has_no_ci` en `true`, al crear y al borrarle el CI, también en las cuentas de las familias. Si no: 422 `Escribe el CI o marca que no tiene`. El formulario necesita la casilla «No tiene CI», marcada al editar a quien no tiene. Con CI, nada cambia. La anterior lo pide solo en `dev` desde el 2027-01-01.
- **El peso de una persona**, declarado o de la balanza, va de más de 0 a 300 kg: 422. En la anterior, solo si es la rama `dev` desde el 2027-01-01.
- **Dos clubes no pueden diferir solo en mayúsculas, tildes o espacios**, ni dos áreas de un torneo: 409, también en `dev`, los clubes desde ese día y las áreas desde el 2027-01-02.
- **Los nombres del equipo se guardan sin espacios alrededor.**
- **`/health` da otra versión**, `1.0.0-beta.<número>`.
- **La pantalla en vivo** pasa a `weigh_in` al vencer la fecha límite; antes podía quedar el estado viejo. El `: ping` sale cada 15 segundos aunque haya cambios que no se ven.
- **Los correos de cierre** están apagados. Si se activan, salen de a 40 por minuto, no todos juntos. Lo demás que cambia en ellos está al final de `rules/outbox.md`.
- **Reintentar los correos** sin `MAIL_FROM` responde 409.
- **Un método que la ruta no acepta** responde el mismo 405, y su cabecera nombra todos los que sí.

Los demás ★ son casos raros, como medio emoji o fechas fuera de los años 1 a 9999. Cada uno está en `rules/`, marcado.

### Cómo se pasan los datos: qué hay que decidir

Aquí no se miró ninguna base de la API anterior, así que no se sabe qué hay hoy en cada una.

1. **Si se pasan.** Si solo hay datos de prueba, conviene empezar vacío y no hacer nada de lo que sigue.
2. **De cuál base:** la de `main` o la de `dev`. La de `main` tiene tablas y columnas de menos, y habría que completarlas con las migraciones de la API anterior antes de copiar.
3. **Los usuarios del equipo no se pasan:** ya está decidido, en `rules/team.md`. Allá las contraseñas están en argon2, que Cloudflare no tiene. Un administrador los crea de nuevo.
4. **Los `id`:** conviene conservarlos, para que sirvan los enlaces que ya existan. Hay que dejar el contador de cada tabla después del último usado.
5. **Las cuentas de las familias** se reconocen por su `firebase_uid`. Sirven si `FIREBASE_PROJECT_ID` es el mismo proyecto.
6. **Los correos pendientes:** hay que decidir si se pasan. Si se pasan sin apagar antes la anterior, la familia puede recibir el mismo dos veces.
7. **Cuándo:** con la API anterior apagada o sin nadie escribiendo, y nunca con un torneo en curso.

Es otra tarea: hace falta un programa que copie los datos, y una prueba con una copia.

## Qué no dice este resultado

- El sorteo es al azar: el juez no compara la llave con la grabada, comprueba que cumpla las reglas.
- La API anterior se grabó con SQLite, no con Postgres.
- Nadie probó todavía el frontend contra esta API, ni una familia de verdad entró con Google, ni salió un correo de verdad.
