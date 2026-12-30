# Los combates de un atleta y los de un club

Quién puede llamar cada operación está en `rules/access.md`; la forma de los 422, en `rules/validation.md`. Cada combate sale con los mismos campos que en la cola, incluida la hora estimada: `rules/queues.md`.

Las dos operaciones son públicas y miran un solo torneo. Traen los combates donde el atleta, o alguien del club, **ya está** de un lado: el de la ronda siguiente aparece cuando llega. Entran los de categoría y los de exhibición, pendientes y terminados. Los pases directos no; los ganados sin pelear y los que quedaron sin nadie para pelear, sí. Antes de iniciar no hay ninguno.

Van por área, por número en la cola, por ronda y por `id`. Al final, los que no tienen área, por ronda y por `id`.

1. El torneo no existe, o está en preparación y no lo pide un `ADMIN`: 404 `Torneo no encontrado`.
2. El atleta o el club no existe: 404 `Atleta no encontrado` o `Club no encontrado`.

## De un atleta: `list_athlete_matches`

| Caso | Situación | Resultado |
|---|---|---|
| mymatch-01 | Uno terminado y dos pendientes, en dos áreas, sin token | 200, en orden y con todos sus datos |
| mymatch-02 | De rojo en uno, de azul en otro, y uno ajeno | los dos suyos |
| mymatch-03 | En dos áreas y también sin área | por área y número; los sin área al final, por ronda y por `id` |
| mymatch-04 | Un pase directo y un ganado sin pelear, sin área | solo el segundo, con el área, el número, la fase y la hora nulos |
| mymatch-05 | Se retiró de uno, y otro quedó sin nadie para pelear | los dos |
| mymatch-06 | Uno de exhibición | sale, con el nombre de su llave y sin categoría |
| mymatch-07 | También pelea en otro torneo, en una categoría y en una exhibición | esos no salen |
| mymatch-08 | Lo mismo, y se pide el otro torneo | salen solo esos dos |
| mymatch-09 | Inscrito, y el torneo no empezó | lista vacía |
| mymatch-10 | No tiene combates | lista vacía |
| mymatch-11 | Va tercero y quinto en la cola, detrás de uno en combate, uno terminado y otros ajenos | la hora estimada cuenta toda la cola, no solo los suyos |
| mymatch-12 | El torneo no tiene hora de inicio | la hora estimada es nula |
| mymatch-13 | Pendiente, pero sin área | sale, con el área y la hora nulas |
| mymatch-14 | Torneo finalizado, y perdió | sale, con el ganador |
| mymatch-15 | Descalificado en una categoría y no en otra | solo sale descalificado en la primera |
| mymatch-16 | Espera a su rival | el otro lado sale nulo |
| mymatch-17 | En combate | `in_combat` `true`, con sus rounds |
| mymatch-18 | El torneo no existe | 404 `Torneo no encontrado` |
| mymatch-19 | El atleta no existe | 404 `Atleta no encontrado` |
| mymatch-20 | No existe ninguno de los dos | 404 `Torneo no encontrado` |
| mymatch-21 | En preparación, sin token | 404 `Torneo no encontrado` |
| mymatch-22 | Lo mismo, la mesa, y el atleta tampoco existe | 404 `Torneo no encontrado` |
| mymatch-23 | En preparación, un `ADMIN` | lista vacía |
| mymatch-24 | Token vencido | 401 `El token venció; inicia sesión de nuevo` |
| mymatch-25 | Los dos `id` mal escritos | 422 con los dos errores, primero el del torneo |
| mymatch-26 | Atleta con CI, fecha de nacimiento, peso y estatura, sin token | no sale ninguno de los cuatro |
| mymatch-27 | Tres con el mismo número en la misma área | por ronda y después por `id` |

## De un club: `list_club_matches`

| Caso | Situación | Resultado |
|---|---|---|
| clubmatch-01 | Uno entre dos del club, uno de cada lado contra otro club, y uno ajeno | los tres suyos, cada uno una vez, con sus clubes y su hora estimada |
| clubmatch-02 | Un pase directo, un ganado sin pelear, uno terminado y uno de exhibición | todos menos el pase directo |
| clubmatch-03 | Sus atletas pelean también en otro torneo, en una categoría y en una exhibición | esos no salen |
| clubmatch-04 | Nadie del club tiene combates | lista vacía |
| clubmatch-05 | Un club sin atletas | lista vacía |
| clubmatch-06 | El torneo no existe | 404 `Torneo no encontrado` |
| clubmatch-07 | El club no existe | 404 `Club no encontrado` |
| clubmatch-08 | No existe ninguno de los dos | 404 `Torneo no encontrado` |
| clubmatch-09 | En preparación, sin token | 404 `Torneo no encontrado` |
| clubmatch-10 | En preparación, un `ADMIN` | lista vacía |
| clubmatch-11 | Token inválido | 401 |
| clubmatch-12 | Los dos `id` mal escritos | 422 con los dos errores, primero el del torneo |
| clubmatch-13 | Atletas con datos privados, sin token | no sale ninguno |
| clubmatch-14 | En dos áreas y también sin área | por área y número; los sin área al final, por ronda y por `id` |
| clubmatch-15 | Torneo finalizado | salen |
| clubmatch-16 | En preparación, la mesa | 404 `Torneo no encontrado` |
