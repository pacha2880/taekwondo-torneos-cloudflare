# Resultado del piloto

Las siete operaciones juntas hacen lo mismo que la API anterior en los 1000 torneos grabados: **62.138 pasos comparados, cero diferencias**. Medido el 2026-12-29 sobre el commit `98b57fe`.

## Qué se comparó

| Operación | Pasos | Aceptados | Rechazados |
|---|---:|---:|---:|
| `get_bracket` | 9.553 | 4.964 | 4.589 |
| `create_round_score` | 19.631 | 16.822 | 2.809 |
| `forfeit_match` | 7.025 | 4.111 | 2.914 |
| `undo_forfeit` | 4.363 | 935 | 3.428 |
| `list_tournament_podiums` | 6.855 | 2.855 | 4.000 |
| `get_tournament_ranking` | 6.832 | 2.832 | 4.000 |
| `start_tournament` | 7.879 | 1.000 | 6.879 |
| **Total** | **62.138** | **33.519** | **28.619** |

Son todos los pasos que hay en las grabaciones: se contaron aparte, leyendo los archivos, y coinciden con los que contó el juez. En cada paso se compara la respuesta y, después, lo que quedó guardado en la base.

## Cuánto tardó

| Comando | Resultado | Tiempo |
|---|---|---:|
| `npm run cases` | 159 casos pasan | 2 s |
| `npm run judge -- --all` | 1000 partidas pasan | 1 min 51 s |
| Las mismas partidas, en cinco partes a la vez | 1000 partidas pasan | 37 s |

## Qué falló

Nada. No hubo que arreglar ningún bug ni tocar `src/`.

Para comprobar que un error sí se nota, se metieron tres, uno por copia del repo. Los casos y el juez, con 100 partidas, detectaron los tres:

| Error | Casos | Juez |
|---|---|---|
| `undo_forfeit` deja deshacer un retiro si el combate siguiente ya tiene un round | `undo-05` | partida 000000, paso 90 |
| `src/medals.ts` toma al ganador como perdedor, rojo por azul | `podium-04` y diez más | partida 000000, paso 70 |
| `src/access.ts` deja ver un torneo en borrador a cualquiera del equipo | `access-17` | partida 000005, paso 61 |

## Qué no dice este resultado

- El sorteo es al azar: en los 1.000 inicios aceptados el juez no compara la llave con la grabada, comprueba que cumpla las reglas.
- En 73 pedidos con un JSON mal escrito no se compara en qué posición está el error, como dice `rules/validation.md`.
- Partido en cinco no corre dos pruebas del juez: que lo juzgado esté escrito y que el sorteo cambie de una vez a otra. La pasada entera sí las corrió.
- `health_check` no está en las grabaciones; la prueba el CI en producción.
- Cuántos errores se escapan lo mide la tarea 09, y cuánto cupo se gasta, la 10.
