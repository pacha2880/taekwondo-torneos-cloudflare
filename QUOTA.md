# Cupos gratis en un día de torneo

**Con 600 teléfonos mirando no entra: las filas leídas llegan al 150 % del cupo.** Lo gastan `list_tournament_podiums` y `get_tournament_ranking`, que recorren el torneo entero cada vez que alguien los mira. Los otros cinco cupos quedan debajo del 50 %. Si podios y ranking se guardan ya calculados, las filas leídas bajan al 38 %.

Medido el 2026-12-29 con un torneo inventado de 300 inscritos. Las filas por pedido son medidas; cuánta gente mira y cuántas veces es un supuesto.

## Cupo por cupo

| Cupo del plan gratis | Tope | Un día de torneo | Uso |
|---|---:|---:|---:|
| Pedidos al Worker | 100.000 por día | 10.761 | 10,8 % |
| Pedidos al Durable Object | 100.000 por día | 10.761 | 10,8 % |
| Duración del Durable Object | 13.000 GB-s por día | 4.608, como máximo | 35,4 % |
| **Filas leídas** | **5.000.000 por día** | **7.484.596** | **149,7 %** |
| Filas escritas | 100.000 por día | 4.265 | 4,3 % |
| Espacio | 5 GB en total | 0,25 MB | menos de 0,01 % |

- **Fuentes oficiales:** [precios de Workers](https://developers.cloudflare.com/workers/platform/pricing/), [límites de Workers](https://developers.cloudflare.com/workers/platform/limits/), [precios de Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/), [límites de Durable Objects](https://developers.cloudflare.com/durable-objects/platform/limits/) y [ciclo de vida](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/). La red de la sesión no abre esas páginas: las cifras se leyeron el 2026-12-29 en los extractos de una búsqueda limitada a ese dominio.
- **Al pasar un tope**, las operaciones de ese tipo fallan hasta las 00:00 UTC, las 20:00 en Bolivia. Como toda operación lee filas, también se frenaría la carga de resultados.
- **Los cupos diarios son de la cuenta**, no del torneo: cualquier otro Worker de la misma cuenta los comparte.
- **Duración:** supone el objeto despierto las 10 horas seguidas, a 128 MB: 36.000 s × 0,128 GB. Si duerme entre pedidos, gasta menos.

## Pedidos de cada operación

El torneo medido tiene 40 llaves de 2, 3, 5, 8 y 12 inscritos (240 personas), 30 inscritos de poomsae y 30 de festival, 20 clubes y 6 áreas. La jornada dura 10 horas.

| Operación | Pedidos | Por qué | Filas leídas por pedido | Filas leídas en el día | Filas escritas en el día |
|---|---:|---|---:|---:|---:|
| `start_tournament` | 1 | se inicia una vez | 9.422 | 9.422 | 2.249 |
| `create_round_score` | 540 | 200 combates, 180 peleados y todos a tres rounds, el máximo | 31,8 | 17.164 | 1.943 |
| `forfeit_match` | 30 | un retiro cada 10 combates, más los 10 que se deshacen | 35,9 | 1.077 | 55 |
| `undo_forfeit` | 10 | un retiro mal cargado cada 20 combates | 24 | 240 | 18 |
| `get_bracket` | 6.580 | 600 teléfonos la miran 10 veces y la mesa la recarga tras cada uno de los 580 cambios | 121,6 | 800.292 | 0 |
| `list_tournament_podiums` | 2.400 | 600 teléfonos los miran 3 veces y una pantalla los pide cada minuto | 1.730 | 4.152.000 | 0 |
| `get_tournament_ranking` | 1.200 | 600 teléfonos lo miran 2 veces | 1.973 | 2.367.600 | 0 |
| Despertar el objeto | hasta 3.600 | se duerme a los 10 s sin pedidos; al despertar comprueba que las tablas existan | 38 | 136.800 | 0 |

- Los 600 teléfonos son uno por inscrito y uno por acompañante. Se eligieron antes de ver las filas y no se ajustaron después.
- Las lecturas se midieron con todos los combates resueltos y las notas de poomsae cargadas, que es cuando más filas hay. `get_bracket` es el promedio de lo que ve cada competidor: el de una llave de 12 lee más que el de una de 2.
- Cada teléfono lee unas 10.350 filas en el día. Con estos supuestos, el 50 % se pasa con unos 118 teléfonos y el cupo entero con unos 359.
- Inscribir a los 300 y armar el torneo escribe 2.644 filas más. Aun si fuera el mismo día, las escritas quedan en 6,9 %.

## Cómo bajarlo

Podios y ranking gastan el 87 % de las filas leídas y solo cambian cuando cambia un resultado o una nota.

Si se guardan en una tabla y se recalculan solo entonces, son 250 cálculos en el día (200 resultados definitivos, 10 retiros mal cargados, las 10 veces que se deshacen y 30 notas de poomsae) en lugar de 3.600. Contando 3.703 filas por cálculo de los dos y 2 por cada vez que alguien mira, las filas leídas bajan a unas 1.900.000: **38 % del cupo**. Las escritas suben muy poco. Es un cálculo, no una medida.

- Guardarlos solo en la memoria del objeto no alcanza para asegurarlo: se pierden cada vez que se duerme.
- Pide una tabla nueva, así que toca `src/schema.sql`. Lo decide Pacha después de este experimento.

## Qué no dice este resultado

- Faltan 84 operaciones. Las que se usan el día del torneo, como pesaje, colas, llamado y poomsae, suman a estos números. La que más importa es la pantalla en vivo: cada persona conectada puede mantener despierto el objeto y leer filas.
- No se mide el tiempo de procesador por pedido.
- Todo salió de la prueba local, con el mismo motor que usa Cloudflare; no se comparó con el panel de la cuenta.

La prueba está en `test/quota.test.ts` y falla si cambia lo que gasta una operación. Entonces hay que corregir también este archivo. El despertar se mide con una copia de la consulta de `src/database.ts`: si esa consulta cambia, hay que cambiar la copia.
