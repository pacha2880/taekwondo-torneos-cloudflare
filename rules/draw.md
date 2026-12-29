# Sorteo de una llave

Entran todos los inscritos de la categoría, también los descalificados.

## Tamaño

La llave es la menor potencia de 2 en la que entran todos: 2, 4, 8, 16… Los lugares que sobran son pases directos. Una llave de tamaño T tiene T − 1 combates. Se guardan en `matches` por ronda y `slot`: la ronda 1 es la primera, y `slot` va desde 0.

El ganador del combate `slot` pasa al combate `slot / 2` (sin decimales) de la ronda siguiente: al lado rojo si `slot` es par, al azul si es impar. `next_match_id` apunta ahí y es nulo en la final.

## A quién le toca cada cosa

En este orden:

1. **Pases directos.** Van a habilitados, sacados de a uno del club que en ese momento tenga más habilitados sin ubicar; si empatan clubes, al azar. Si no alcanzan los habilitados, el resto va a descalificados al azar.
2. **Rival de cada descalificado.** Un habilitado, sacado otra vez del club con más gente sin ubicar, mientras queden habilitados.
3. **Habilitados entre sí.** Con el mínimo posible de combates entre dos del mismo club. Todo lo demás es al azar.
4. **Descalificados que sobran.** Entre ellos.

Los integrantes de un club se eligen al azar, y también quién va de rojo y quién de azul.

## Dónde cae cada combate

El orden de cabezas de serie se arma así: para 1 es `[1]`. Para T, cada número `n` del orden de T / 2 se cambia por `n` y `T + 1 − n`.

| Tamaño | Orden |
|---|---|
| 2 | 1, 2 |
| 4 | 1, 4, 2, 3 |
| 8 | 1, 8, 4, 5, 2, 7, 3, 6 |

El combate `slot` toma los números en las posiciones `2 × slot` y `2 × slot + 1`. Si el mayor de los dos supera la cantidad de inscritos, ahí va un pase directo. Con 5 inscritos son los `slot` 0, 2 y 3. Los pases directos se reparten al azar entre esos lugares, y los combates con dos atletas entre los demás.

En un pase directo el atleta va de rojo y el azul queda nulo.

## Cómo nace cada combate

| Caso | Primera ronda | `status` | Ganador |
|---|---|---|---|
| draw-01 | Dos habilitados | `PENDING` | nulo |
| draw-02 | Un habilitado contra un descalificado | `WALKOVER` | el habilitado |
| draw-03 | Dos descalificados | `NO_CONTEST` | nulo |
| draw-04 | Un habilitado solo | `BYE` | él |
| draw-08 | Un descalificado solo | `NO_CONTEST` | nulo |

Quien gana así ya ocupa su lugar en la ronda siguiente. Después se aplican las victorias automáticas de [match.md](match.md), ronda por ronda. Nacen con `phase` `PENDING`, sin inspeccionar y con `finished_at`, `win_method`, `forfeited_athlete_id` y `result_recorded_by` nulos.

## Ejemplos completos

| Caso | Inscritos | Primera ronda, por `slot` | Después |
|---|---|---|---|
| draw-05 | 5 habilitados | pase, combate, pase, pase | todo por pelear |
| draw-06 | 2 habilitados y 1 descalificado | pase para uno; el otro le gana al descalificado | final por pelear |
| draw-07 | 1 habilitado y 2 descalificados | pase para el habilitado; los otros dos, `NO_CONTEST` | el habilitado es campeón con `WALKOVER` |
| draw-08 | 3 descalificados | todo `NO_CONTEST` | final `NO_CONTEST`, sin campeón |
| draw-09 | 2 clubes con 2 cada uno | ningún combate entre compañeros | |
| draw-10 | 3 de un club y 1 de otro | un solo combate entre compañeros, que es inevitable | |
| draw-11 | 2 de un club y 1 de otro | el pase es para el club de 2 | |
| draw-12 | 2 habilitados de un club, 1 de otro y 1 descalificado | el rival del descalificado sale del club de 2 | |
| draw-13 | 2 de un club y 1 de cada uno de otros dos | ningún combate entre compañeros | |
| draw-14 | 1 habilitado y 4 descalificados | pase para el habilitado; lo demás, `NO_CONTEST` | gana la semifinal y la final con `WALKOVER` |
| draw-15 | 5 descalificados | todo `NO_CONTEST` | todo `NO_CONTEST`, sin campeón |

La llave guarda `size`, `tournament_id`, `category_id`, `generated_at` con la hora actual y `name` nulo.
