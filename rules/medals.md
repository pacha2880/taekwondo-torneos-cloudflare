# Medallas, podios y ranking

`list_tournament_podiums` y `get_tournament_ranking` muestran lo que haya hasta el momento en que se piden.

| Podio | Ranking | Situación | Resultado |
|---|---|---|---|
| podium-01 | ranking-01 | El torneo no existe o está en preparación | 404 `Torneo no encontrado` |
| podium-02 | ranking-02 | Inscripciones abiertas o pesaje | 409 `Los resultados se conocen desde que empieza el torneo` |

Con el torneo `IN_PROGRESS` o `FINISHED`, 200.

## Medallas de una categoría con llave

Mientras la final no tenga ganador, no hay medallas. **Perdió peleando** es el que no ganó un combate `FINISHED`.

- **Oro:** quien ganó la final.
- **Plata:** el primero que exista de esta lista:
  1. quien se retiró en la final, o perdió peleando la final;
  2. quien perdió peleando la semifinal contra el campeón;
  3. quien se retiró en la semifinal contra el campeón.
- **Bronce:** el primero que exista y no sea la plata:
  1. quien perdió peleando la semifinal contra el campeón;
  2. quien perdió peleando la otra semifinal;
  3. quien se retiró en la semifinal contra el campeón;
  4. quien se retiró en la otra semifinal.

Con 2 inscritos no hay semifinal: la plata sale solo del punto 1 y no hay bronce. Hay un solo bronce. Quien perdió por descalificado en el pesaje no lleva medalla.

**`without_fight`** es `true` si el campeón no tuvo ningún combate `FINISHED` ni con `forfeited_athlete_id`: ganó solo con pases directos y victorias automáticas.

En los casos, la llave de 4 es 1 contra 2, y 3 contra 4.

| Caso | Situación | Oro | Plata | Bronce |
|---|---|---|---|---|
| podium-03 | Falta jugar la final | | | |
| podium-04 | Todo peleado: 1 y 3 ganan su semifinal, y 3 la final | 3 | 1 | 4 |
| podium-05 | 1 se retira en la final | 3 | 1 | 4 |
| podium-06 | 2 se retira ante 1, el campeón; 4 perdió peleando | 1 | 3 | 4 |
| podium-07 | 2 y 4 se retiran en las semifinales; gana 1 | 1 | 3 | 2 |
| podium-08 | 2 estaba descalificado; 4 se retira ante 3 | 1 | 3 | 4 |
| podium-09 | 1 le gana peleando a 2; la otra semifinal fue `NO_CONTEST` | 1 | 2 | |
| podium-10 | 2 se retira ante 1; la otra semifinal fue `NO_CONTEST` | 1 | 2 | |
| podium-11 | 2 y 4 estaban descalificados; 1 le gana la final a 3 | 1 | 3 | |
| podium-12 | Llave de 2, peleada | 2 | 1 | |
| podium-13 | Llave de 2, con 1 descalificado; `without_fight` `true` | 2 | | |
| podium-14 | Llave de 2, y 1 se retira | 2 | 1 | |
| podium-15 | 1 pasa directo y la otra semifinal fue `NO_CONTEST`; `without_fight` `true` | 1 | | |

## Medallas de una categoría de combate sin llave

| Caso | Situación | Resultado |
|---|---|---|
| podium-16 | Un solo inscrito, habilitado | oro para él, `without_fight` `true` |
| podium-17 | Un solo inscrito, descalificado | sin medallas, `without_fight` `false` |
| podium-18 | Sin inscritos | sin medallas, `without_fight` `false` |

## Medallas de poomsae

- Con 2 inscritos o más: los tres puntajes más altos, en orden. Quien no tiene puntaje no lleva medalla.
- Con un solo inscrito con puntaje, según los mínimos de su grupo de grado, que valen con «igual o mayor». Un mínimo nulo siempre se cumple. Se prueba en orden `poomsae_min_gold`, `poomsae_min_silver` y `poomsae_min_bronze`: lleva la primera que cumpla, o ninguna.
- `without_fight` es siempre `false`.

| Caso | Situación, con mínimos 8, 7 y 6 | Resultado |
|---|---|---|
| podium-19 | Cuatro competidores | los tres mejores, aunque no lleguen a los mínimos |
| podium-20 | Dos competidores, uno sin puntaje | oro para el que tiene puntaje |
| podium-21 | Uno solo, con 8 | oro |
| podium-22 | Uno solo, con 7,99 | plata |
| podium-23 | Uno solo, con 6 | bronce |
| podium-24 | Uno solo, con 5,99 | nada |
| podium-25 | Uno solo, con 1 y mínimos nulos | oro |
| podium-26 | Uno solo, sin puntaje | nada |

## Podios

Una fila por categoría del torneo, por id, sin las de Festival. También aparecen las que no tienen medallas, con nulos. Las llaves de exhibición no cuentan.

| Caso | Situación | Resultado |
|---|---|---|
| podium-27 | Solo hay categorías Festival | lista vacía |
| podium-28 | Una de poomsae y una de combate | las dos, cada una con su nombre completo |
| podium-29 | El torneo está `FINISHED` | 200, con sus medallas |

## Ranking de clubes

Suma por el club con el que compite cada atleta (`rules/registrations.md`). Los puntos salen del torneo, nunca de una constante:

| Cuenta como | Quién | Puntos |
|---|---|---|
| `gold` | oro de una llave, aunque haya ganado sin pelear, y oro de poomsae | `points_gold` |
| `silver` y `bronze` | plata y bronce | `points_silver` y `points_bronze` |
| `without_fight` | oro del único inscrito de una categoría de combate sin llave | `points_without_fight` |
| `festival` | cada inscrito en una categoría Festival | `points_festival` |

Un club sin nada de esto no aparece. Uno que suma 0 puntos sí.

Orden: más puntos, más oros, más platas, más bronces y, al final, nombre del club según [data.md](data.md).

| Caso | Situación | Resultado |
|---|---|---|
| ranking-03 | El torneo da 10, 4 y 2 puntos | se usan esos, no 7, 3 y 1 |
| ranking-04 | Único inscrito | suma `without_fight`, no `gold` |
| ranking-05 | Campeón de una llave por rival descalificado | suma `gold` |
| ranking-06 | Festival | suma cada inscrito, haya o no medallas |
| ranking-07 | Todo suma 0 puntos | los clubes aparecen igual |
| ranking-08 | Empate en puntos | va antes el que tiene más oros |
| ranking-09 | Poomsae | el oro suma `gold` |
| ranking-10 | Todavía no hay nada que sumar | lista vacía |
| ranking-11 | Empate en puntos y oros | va antes el que tiene más platas |
| ranking-12 | Empate en puntos, oros y platas | va antes el que tiene más bronces |
| ranking-13 | El torneo está `FINISHED` | 200, con sus puntos |
| ranking-14 | Festival con un inscrito `DISQUALIFIED` y otro `NO_SHOW` | suman igual |
