# Finalizar un torneo: `finish_tournament`

Quién puede llamarla está en `rules/access.md`; los estados, en `rules/start.md`; el nombre completo de una categoría, en `rules/data.md`.

Pasa el torneo de `IN_PROGRESS` a `FINISHED`, sin vuelta atrás, y responde 200 con sus datos (`rules/tournament.md`). No cambia nada más. Mira en este orden:

1. El torneo no existe: 404 `Torneo no encontrado`.
2. No está `IN_PROGRESS`: 409 `Solo se puede finalizar un torneo en curso`.
3. Queda algún combate `PENDING`: 409 `Quedan combates por jugar en: ` y los nombres separados por `, `. Primero las categorías por `id`, con su nombre completo; después las llaves de exhibición por `id`, con el suyo. Cada una sale una sola vez.
4. A algún inscrito de poomsae le falta el puntaje y no está marcado ausente: 409 `Faltan puntajes de poomsae en: ` y las categorías igual, por `id`.

| Caso | Situación | Resultado |
|---|---|---|
| finish-01 | Todos los combates terminados | 200 `finished` |
| finish-02 | Un combate sin jugar | 409 con su categoría, y sigue en curso |
| finish-03 | Faltan en dos categorías y en dos exhibiciones, con llaves creadas en otro orden | 409: las categorías por `id` y después las exhibiciones; la categoría terminada no sale |
| finish-04 | Varios sin jugar en la misma llave | 409, una sola vez |
| finish-05 | Solo falta la final | 409 |
| finish-06 | Terminados de cada clase: por puntos, por retiro, sin pelear, pase directo y sin competencia | 200 |
| finish-07 | Solo falta una exhibición | 409 con su nombre |
| finish-08 | Con las exhibiciones terminadas | 200 |
| finish-09 | Un inscrito de poomsae sin puntaje | 409 de poomsae |
| finish-10 | Poomsae con puntajes y ausentes de los dos motivos | 200 |
| finish-11 | Faltan puntajes en dos categorías, dos de ellos en la misma | 409: cada una una vez, por `id` |
| finish-12 | Faltan combates y puntajes | 409 de los combates |
| finish-13 | Festival con inscritos, y una categoría de un solo inscrito | 200: no tienen llave |
| finish-14 | Sin inscritos | 200 |
| finish-15 | Ya finalizado | 409 `Solo se puede finalizar un torneo en curso` |
| finish-16 | En pesaje | 409, el mismo texto |
| finish-17 | En preparación | 409, el mismo texto |
| finish-18 | No existe | 404 |
| finish-19 | A otro torneo le faltan combates, exhibiciones y puntajes | 200 |
| finish-20 | Un usuario con todos los roles menos `ADMIN` | 403, y sigue en curso |
| finish-21 | Sin token | 401 con su cabecera |
| finish-22 | Un usuario del equipo con rol `ADMIN` | 200 |
| finish-23 | Un `id` que no es un número | 422 `int_parsing` |
| finish-24 | Alguien mira la pantalla en vivo | le llega un `snapshot` con `finished` |
| finish-25 | Tuvo puntaje, y se borró al corregirlo | 409 de poomsae |
