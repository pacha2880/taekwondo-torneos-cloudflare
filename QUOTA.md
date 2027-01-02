# Cupos gratis en un día de torneo

**Con 600 teléfonos mirando entra: el cupo más usado son las filas leídas, con el 38 %, y el 40 % con la pantalla en vivo.** Los seis quedan debajo del 50 %. Las cuentas de abajo que parten de «39,3 %» son de antes de la tarea 112, que bajó el día en 70.240 filas (2027-01-01), así que queda un poco más de lo que dicen. Tampoco suman todavía ese 2,5 %, ni el 0,1 % que agregó mirar al despertar si hay un torneo por cerrar.

Medido el 2026-12-29 con un torneo inventado de 300 inscritos. Las filas por pedido son medidas; cuánta gente mira y cuántas veces es un supuesto, y el total del día es la multiplicación.

## Cupo por cupo

| Cupo del plan gratis | Tope | Un día de torneo | Uso |
|---|---:|---:|---:|
| Pedidos al Worker | 100.000 por día | 10.761 | 10,8 % |
| Pedidos al Durable Object | 100.000 por día | 10.761 | 10,8 % |
| Duración del Durable Object | 13.000 GB-s por día | 4.608, como máximo | 35,4 % |
| **Filas leídas** | **5.000.000 por día** | **1.898.969** | **38,0 %** |
| Filas escritas | 100.000 por día | 5.265 | 5,3 % |
| Espacio | 5 GB en total | 0,28 MB | menos de 0,01 % |

- **Fuentes oficiales:** [precios de Workers](https://developers.cloudflare.com/workers/platform/pricing/), [límites de Workers](https://developers.cloudflare.com/workers/platform/limits/), [precios de Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/), [límites de Durable Objects](https://developers.cloudflare.com/durable-objects/platform/limits/) y [ciclo de vida](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/). La red de la sesión no abre esas páginas: las cifras se leyeron el 2026-12-29 en los extractos de una búsqueda limitada a ese dominio.
- **Al pasar un tope**, las operaciones de ese tipo fallan hasta las 00:00 UTC, las 20:00 en Bolivia. Como toda operación lee filas, también se frenaría la carga de resultados.
- **Los cupos diarios son de la cuenta**, no del torneo: cualquier otro Worker de la misma cuenta los comparte.
- **Duración:** supone el objeto despierto las 10 horas seguidas, a 128 MB: 36.000 s × 0,128 GB. Si duerme entre pedidos, gasta menos.

## Pedidos de cada operación

El torneo medido tiene 40 llaves de 2, 3, 5, 8 y 12 inscritos (240 personas), 30 inscritos de poomsae y 30 de festival, 20 clubes y 6 áreas. La jornada dura 10 horas.

| Operación | Pedidos | Por qué | Filas leídas por pedido | Filas leídas en el día | Filas escritas en el día |
|---|---:|---|---:|---:|---:|
| `start_tournament` | 1 | se inicia una vez | 9.446 | 9.446 | 2.249 |
| `create_round_score` | 540 | 200 combates, 180 peleados y todos a tres rounds, el máximo | 31,8 | 17.164 | 1.943 |
| `forfeit_match` | 30 | un retiro cada 10 combates, más los 10 que se deshacen | 35,9 | 1.077 | 55 |
| `undo_forfeit` | 10 | un retiro mal cargado cada 20 combates | 24 | 240 | 18 |
| `get_bracket` | 6.580 | 600 teléfonos la miran 10 veces y la mesa la recarga tras cada uno de los 580 cambios | 121,6 | 800.292 | 0 |
| `list_tournament_podiums` | 2.400 | 600 teléfonos los miran 3 veces y una pantalla los pide cada minuto | 1.609 al calcular, 2 al mirar | 406.550 | 500 |
| `get_tournament_ranking` | 1.200 | 600 teléfonos lo miran 2 veces | 1.814 al calcular, 2 al mirar | 455.400 | 500 |
| Despertar el objeto | hasta 3.600 | se duerme a los 10 s sin pedidos; al despertar comprueba que las tablas existan y, si no hay una alarma puesta, busca torneos por cerrar: una fila más por cada torneo guardado | 58 | 208.800 | 0 |

- Los 600 teléfonos son uno por inscrito y uno por acompañante. Se eligieron antes de ver las filas y no se ajustaron después.
- Las lecturas se midieron con todos los combates resueltos y las notas de poomsae cargadas, que es cuando más filas hay. `get_bracket` es el promedio de lo que ve cada competidor: el de una llave de 12 lee más que el de una de 2.
- Cada teléfono lee unas 1.226 filas en el día. Con estos supuestos, el 50 % se pasa con unos 1.090 teléfonos y el cupo entero con unos 3.130.
- Inscribir a los 300 y armar el torneo escribe 2.644 filas más. Aun si fuera el mismo día, las escritas quedan en 7,9 %.

## Ver las categorías

`list_categories` no está en la tabla: falta saber cuántas veces la pide cada teléfono. Con diez torneos guardados y uno de 242 categorías y 60 llaves, `?tournament_id=1` lee 335 filas por pedido (2026-12-30); uniendo todas las tablas eran unas 790. Lo mide `test/quota.test.ts`.

- Cada 1.000 pedidos de 335 filas suman 6,7 % al cupo. Desde el 39,3 % de hoy, el 50 % se pasa con unos 1.595 pedidos en un día: menos de tres por cada uno de los 600 teléfonos.
- Cuántas veces la pide cada teléfono depende de la aplicación, y no se supuso ningún número. Si son más, hay que guardarla ya calculada, como los podios.
- Sin `tournament_id` recorre las categorías de todos los torneos que se pueden ver, también con `grade_group_id`, que no tiene índice. La aplicación tiene que mandar el torneo.
- Las demás del grupo pesan poco: un torneo lee 1 fila; una categoría, 6; sus inscritos, 23 con 5 personas; la estructura, 145, y unas 75 más por cada otro torneo guardado, porque sus tablas no tienen índice por torneo. Crear un torneo escribe 571 y cambiar su estructura, unas 370, porque vuelve a guardar todas sus categorías.

## Clubes y atletas

Medido el 2026-12-30 al preparar el grupo 3, con el código de ensayo, que no se subió: 300 atletas, 20 clubes y diez torneos de 242 categorías. No están en la tabla porque, salvo ver los clubes, solo las usa un `ADMIN`.

| Operación | Filas leídas por pedido |
|---|---:|
| `list_clubs` | 20: una por club |
| `get_club`, `get_athlete` | 7 o menos |
| `create_club`, `update_club` | una por club, para comparar el nombre sin tildes, y 7 o menos más; calculado el 2027-01-01, sin medir |
| `list_athletes`, con búsqueda o sin ella | 360, medido con el código publicado en `test/quota.test.ts`; 301 si nadie coincide |
| `list_eligible_categories` | 288, medido con el código publicado en `test/quota.test.ts` |
| `create_athlete` | 316, casi todas para avisar de un parecido |
| `update_athlete`, inscrito en un torneo abierto | 309 si no cambia dónde encaja, como un nombre nuevo; 589 si cambia el peso y sigue encajando; 596 si pasa a otra categoría. Medido con el código publicado en `test/quota.test.ts` |

- Registrar a los 300 de a uno lee unas 50.000 filas: 1 % del cupo.
- La búsqueda recorre a todos los atletas. Si la pantalla busca con cada letra, 1.000 búsquedas son 7,2 % del cupo.
- **Crece con los años:** los atletas no se borran, y no hay índice por fecha de nacimiento. Con 3.000 guardados, registrar a otros 300 leería unas 950.000 filas, el 19 %. Un índice lo arregla, pero cambia la base ya publicada (`MEMORY.md` dice cómo).

## Inscripción y pesaje

Medido el 2026-12-30 al preparar el grupo 4, con el código de ensayo, que no se subió: nueve torneos de 242 categorías con 300 inscritos cada uno, en 60 categorías. Solo las usan el pesaje y un `ADMIN`.

| Operación | Filas leídas por pedido |
|---|---:|
| `create_registration` | 86 |
| `update_registration_category` | 63 |
| `record_weigh_in`, `clear_weigh_in`, `allow_second_weigh_in`, `disqualify_for_weight` | 19 |
| `delete_registration` | 4 |
| `list_registrations` de una categoría con 5 inscritos | 22, medido con el código publicado en `test/quota.test.ts` |
| `list_registrations` de un torneo | 1.112, medido igual |
| `list_registrations` sin filtros | 9.485, con 2.700 inscripciones, medido igual |

- Inscribir a 300 y pesarlos una vez lee unas 31.500 filas: 0,6 % del cupo. Cada una de esas operaciones escribe 4 filas o menos.
- **Lo que pesa es la lista.** Si la pantalla la pide entera tras cada uno de 300 pesajes, son 333.600 filas: 6,7 % del cupo. En el día del torneo, que ya usa 39,3 %, el 50 % se pasa con unos 480 pedidos de la lista entera. Conviene pedirla por categoría.
- Sin filtros recorre las inscripciones de todos los torneos, y crece con los años. La aplicación tiene que mandar el torneo.

## Áreas y colas

Medido el 2026-12-30 al preparar el grupo 5, con el código de ensayo, que no se subió: el torneo de 240 inscritos en 40 llaves, con 6 áreas y diez torneos guardados.

| Operación | Filas leídas por pedido |
|---|---:|
| `list_areas` | 8 |
| `create_area`, `update_area` | 5 o menos, y una por área del torneo, para comparar el nombre sin tildes; calculado el 2027-01-02, sin medir |
| `get_area_queue` de 34 combates sin empezar, medido con el código publicado en `test/quota.test.ts` | 263 |
| `get_area_queue` de 22 combates ya terminados, con tres rounds cada uno | 411 |
| `reorder_area_queue` de 34 combates | 333, y escribe 34 |
| `move_match_to_area` | 128, y escribe 4 |
| `assign_areas_to_categories` de una categoría | 193 |
| `assign_areas_to_categories` de todo un género | 3.435, y escribe 634 |
| `delete_area` | 3.171: al borrar, la base busca en todas las categorías guardadas |

- **Lo que pesa es ver la cola, que es pública.** Desde el 39,3 % de hoy, el 50 % se pasa con unos 1.300 pedidos en un día: unos dos por cada uno de los 600 teléfonos. Un teléfono no tiene que pedirla cada pocos segundos; para eso está la pantalla en vivo (grupo 6), que se prepara contando este gasto.
- Las demás las usa un `ADMIN` pocas veces en el día.

## Pantalla en vivo

Medido el 2026-12-30 con el código publicado, en `test/quota.test.ts`: el torneo de 300 inscritos entre diez guardados, con sus 200 combates llamados, inspeccionados y peleados a tres rounds, alguien mirando todo el tiempo y los podios pedidos tras cada round. `get_match` se midió con el código de ensayo.

| Operación | Pedidos | Filas leídas por pedido | Filas leídas en el día |
|---|---:|---:|---:|
| `call_match_to_inspection` | 200 | 111, y 204 la que más | 22.104 |
| `set_match_inspection` | 400 | 108, y 201 la que más | 43.008 |
| `create_round_score` | 600 | 132, y 244 la que más | 79.288 |
| `get_live_board`, `stream_live_board`, `list_athlete_matches`, `list_club_matches` | todos | 0 o 1, si el torneo ya está en memoria | casi nada |
| La primera vez, o después de un cambio que no dice qué llave tocó | | 2.153 al empezar y 4.072 al terminar | |
| `get_match` | | 17 | |

- **Suma 2,5 % al cupo: el día queda en 40,5 %.** Es la suma de las tres primeras filas menos los 17.164 que `create_round_score` ya contaba arriba.
- **Lo que pesa son los demás cambios.** Cada vez que alguien edita un atleta, mueve un combate o crea un club con gente mirando, se lee todo de nuevo. Con 100 en el día son hasta 8,1 % más, y se pasa el 50 % con unos 100. Calcular los podios o el ranking también escribe, pero no obliga a leer nada: no se ve en la pantalla.
- Si nadie tiene abierta la pantalla, el objeto se duerme a los 10 segundos y olvida lo que tenía. Pedir la foto cada tanto lee entonces todo cada vez: 1.000 fotos así son de 43 % a 81 % del cupo. La aplicación tiene que usar el stream y dejar la foto como respaldo.

## Correcciones y exhibición

Medido el 2026-12-30 al preparar el grupo 7, con el código de ensayo, que no se subió: el torneo de 300 inscritos entre diez guardados, con alguien mirando la pantalla en vivo. Salvo ver las llaves de exhibición, solo las usa un `ADMIN`.

| Operación | Filas leídas por pedido |
|---|---:|
| `create_match_correction`, en una llave de 12, medido con el código publicado en `test/quota.test.ts` | 204 |
| `list_match_corrections`, con una | 7 |
| `list_exhibition_candidates` | 1.240 |
| `create_exhibition_bracket`, con cinco | 3.921, con la foto leída de nuevo |
| `list_exhibition_brackets` y `get_exhibition_bracket`, con una de cinco | 37 y 36 |
| `delete_exhibition_bracket`, de cinco | 20.934 |

- **Pesan poco:** 20 correcciones y 5 llaves armadas en un día son 0,5 % del cupo.
- **Borrar una llave es caro:** por cada combate, SQLite recorre todos los guardados para comprobar que ninguno le apunte, porque `next_match_id` no tiene índice. Son 0,4 % del cupo cada vez, y crece con los torneos guardados. Se borra pocas veces: un índice cambiaría la base ya publicada.
- **Ver las llaves de exhibición es público.** Mil pedidos con una sola llave son 0,7 % del cupo.

## Poomsae y premiación

Medido el 2026-12-30 al preparar el grupo 8, con el código de ensayo, que no se subió: el torneo de 300 inscritos entre diez guardados, con alguien mirando la pantalla en vivo. Después de cargar un puntaje o entregar un premio, la pantalla no leyó ninguna fila.

| Operación | Filas leídas por pedido |
|---|---:|
| `record_score`, en una categoría de 10 | de 31 a 41, medido con el código publicado en `test/quota.test.ts` |
| `mark_absence`, `clear_absence` | 7 |
| `create_poomsae_score_correction` | 42 |
| `list_poomsae_score_corrections`, con una | 5 |
| `get_poomsae_ranking`, de 10 | 53 |
| `list_awards`, medido con el código publicado en `test/quota.test.ts` | 2.120 |
| `mark_award_delivered`, en una llave de 12, medido con el código publicado en `test/quota.test.ts` | 146 |
| `unmark_award_delivered`, `get_scoresheet`, en una llave de 12, con la pantalla en vivo ya en memoria | 144 y 143 |

- **Entregar los 300 premios es 1 % del cupo**, contando 146 filas cada uno y si se lee solo la categoría de cada inscripción. Leer el torneo entero en cada entrega sería 14,5 %.
- **Lo que pesa es `list_awards`.** Desde el 42,9 % del día con todo lo demás, el 50 % se pasa con unas 145 listas. La pantalla de premiación tiene que pedirla una vez y cambiar cada fila con lo que responde la entrega, no volver a pedirla.
- **La clasificación es pública.** Mil pedidos son 1,1 % del cupo.

## Cierre y correos

Medido el 2026-12-30 al preparar el grupo 9, con el código de ensayo, que no se subió: 300 inscritos de 150 cuentas en 46 categorías, y 200 combates.

| Qué | Filas leídas | Filas escritas |
|---|---:|---:|
| `finish_tournament` | 421 | 1 |
| `list_outbox`, de 151 correos | 152 | 0 |
| La vuelta que arma los 151 correos y envía 40 | 4.170 | 494 |
| Las tres vueltas que envían los demás | 518 a 626 cada una | 40 o menos cada una |

- **Todo el cierre es 0,1 % de las filas leídas** y 0,6 % de las escritas, y pasa días antes del torneo.
- Enviar un correo no cambia la pantalla en vivo: si no lo dice, alguien mirando hace leer todo de nuevo después de cada vuelta.

## Cuentas de las familias

Medido el 2026-12-30 al preparar el grupo 10, con el código de ensayo, que no se subió: diez torneos guardados de 242 categorías y 300 inscritos, 3.000 atletas y 1.500 cuentas, con alguien mirando la pantalla en vivo.

| Operación | Filas leídas por pedido | Escritas |
|---|---:|---:|
| Entrar por primera vez, sumada a la operación | 9 | 3 |
| Entrar otra vez | 1 | 0 |
| `list_my_athletes`, con dos | 10 | 0 |
| `read_my_athlete` | 5 | 0 |
| `create_my_athlete` | 3.022 | 4 |
| `update_my_athlete`, y 495 más para la pantalla en vivo | 3.011, y 3.277 si cambia de categoría | 2 a 5 |
| `list_my_athlete_eligible_categories` | 262 | 0 |
| `list_my_registrations`, con dos de un mismo atleta | 22 | 0 |
| `create_my_registration` | 294 | 4 |
| `delete_my_registration` | 6 | 1 |
| `list_accounts` | 1.501 | 0 |
| `update_account`, `link_athlete_to_account`, `unlink_athlete_from_account` | 2 a 7 | 1 o 2 |

- **Crear y editar es lo que pesa,** y no el día del torneo: buscar parecidos recorre a todos los atletas, como en `create_athlete`. Con 3.000 guardados, que las familias registren a 300 en un día son 18 % del cupo. Lo arregla el mismo índice por fecha de nacimiento.
- Ver sus atletas, inscripciones y categorías mil veces en un día es entre 0,2 % y 5,2 % del cupo.
- Las claves de Google leen una fila cada vez que el objeto despierta y escriben una por hora. No están en la tabla.

## Cómo se bajó

Antes, `list_tournament_podiums` y `get_tournament_ranking` recorrían el torneo entero cada vez que alguien los miraba, y las filas leídas llegaban a 7.484.596: 149,7 % del cupo. Pacha aprobó guardarlos ya calculados (2026-12-29).

- La primera vez que alguien los pide se calculan y se guardan en `calculated_results`. Las siguientes leen 2 filas.
- Unos disparadores de `src/calculated_results.sql` borran lo guardado cuando cambia un dato del que dependen, lo cambie la operación que lo cambie. `test/calculated_results.test.ts` prueba cada uno.
- La tabla cuenta el peor caso: 250 cálculos de cada uno en el día (200 resultados definitivos, 10 retiros mal cargados, las 10 veces que se deshacen y 30 notas de poomsae). Si nadie mira entre dos cambios, son menos.
- Cada cálculo escribe 2 filas: una al guardar y otra al borrar.

## Qué no dice este resultado

- La tabla del comienzo tiene solo las siete primeras operaciones. Las demás están medidas en sus secciones, y el día entero, sumado, en `CONTRACT.md`.
- No se mide el tiempo de procesador por pedido.
- Todo salió de la prueba local, con el mismo motor que usa Cloudflare; no se comparó con el panel de la cuenta.

La prueba está en `test/quota.test.ts` y falla si cambia lo que gasta una operación. Entonces hay que corregir también este archivo. El despertar se mide con `createMissingTables` de `src/database.ts` y con `scheduleIfForgotten`.
