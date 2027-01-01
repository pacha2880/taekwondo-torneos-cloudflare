# Los casos del club con el que compite un atleta

La regla está en «El club con el que compite» de `rules/registrations.md`.

Usan el club de la inscripción el sorteo, las llaves de exhibición, los combates y las colas, `list_club_matches`, la pantalla en vivo, los inscritos de una categoría, los podios, la premiación, la clasificación de poomsae y el ranking. Si el club cambia de nombre, todos los torneos muestran el nuevo.

La familia lo cambia con `update_my_athlete` y el administrador con `update_athlete`. El atleta cambia siempre, sin ningún error por esto. Mandar el club que ya tenía no cuenta como cambio. En las respuestas de inscripción, `athlete` sale con su club de ahora.

## Cambia el club del atleta

| Caso | Situación | Resultado |
|---|---|---|
| competingclub-01 | Lo cambia la familia, con inscripciones abiertas | la inscripción cambia |
| competingclub-02 | Lo cambia la familia, en pesaje | conserva el anterior, y el atleta cambia |
| competingclub-03 | Lo cambia la familia, en curso | conserva el anterior, y el atleta cambia |
| competingclub-04 | Lo cambia la familia, finalizado | conserva el anterior, y el atleta cambia |
| competingclub-05 | Lo cambia un administrador, con inscripciones abiertas | la inscripción cambia |
| competingclub-06 | Lo cambia un administrador, en pesaje | la inscripción cambia |
| competingclub-07 | Lo cambia un administrador, en curso | la inscripción cambia |
| competingclub-08 | Lo cambia un administrador, finalizado | conserva el anterior, y el atleta cambia |
| competingclub-09 | La familia, en el instante exacto de la fecha límite | conserva el anterior |
| competingclub-10 | La familia, un microsegundo antes de la fecha límite | la inscripción cambia |
| competingclub-11 | Un administrador, en el instante exacto de la fecha límite | la inscripción cambia |
| competingclub-12 | La familia, inscrito en tres torneos: abierto, en pesaje y finalizado | cambia solo la del abierto |
| competingclub-13 | Un administrador, inscrito en tres: finalizado, en curso y en pesaje | cambian las dos sin finalizar |
| competingclub-14 | La familia, dos inscripciones en un torneo abierto | cambian las dos |
| competingclub-15 | La familia, dos inscripciones en un torneo en pesaje | ninguna cambia |
| competingclub-16 | Un administrador, dos inscripciones en un torneo en curso | cambian las dos |
| competingclub-17 | Hay otro atleta inscrito en la misma categoría | el suyo no cambia |
| competingclub-18 | Un administrador cambia el nombre y manda el club que el atleta ya tenía; la inscripción tiene otro | la inscripción conserva el suyo |
| competingclub-19 | La familia cambia el club y el peso, confirmado, con inscripciones abiertas | la inscripción pasa de categoría y cambia de club |
| competingclub-20 | Lo mismo, sin confirmar | 409, y no cambia nada |
| competingclub-49 | Lo cambia un administrador, en preparación | la inscripción queda como está |

## Se inscribe o cambia de categoría

| Caso | Situación | Resultado |
|---|---|---|
| competingclub-21 | Se inscribe a un atleta | guarda su club de ahora |
| competingclub-22 | Ya inscrito, la familia le cambió el club en pesaje y se lo inscribe en poomsae | guarda el de la otra inscripción, y `athlete` muestra el de ahora |
| competingclub-23 | Su otra inscripción es de otro torneo | guarda el de ahora |
| competingclub-24 | Una familia agrega otra modalidad, y su otra inscripción tiene otro club | guarda el de la otra inscripción |
| competingclub-25 | En el torneo hay otro atleta, con otro club | guarda el suyo |
| competingclub-26 | La inscripción pasa de categoría | conserva el club |

## Qué club se muestra

En estos casos el club de la inscripción no es siempre el que el atleta tiene ahora.

| Caso | Situación | Resultado |
|---|---|---|
| competingclub-27 | El ranking | suma al club de la inscripción |
| competingclub-28 | Los podios | muestran el de la inscripción |
| competingclub-29 | La cola de un área | muestra el de la inscripción |
| competingclub-30 | La pantalla en vivo | muestra el de la inscripción |
| competingclub-31 | Los combates del club de la inscripción | salen |
| competingclub-32 | Los combates del club actual del atleta, que es otro | lista vacía |
| competingclub-33 | Los inscritos de una categoría | muestran el de la inscripción |
| competingclub-34 | La premiación | muestra el de la inscripción |
| competingclub-35 | La planilla de una categoría | muestra el de la inscripción, en combates y lugares |
| competingclub-36 | La clasificación de poomsae | muestra el de la inscripción |
| competingclub-37 | El ranking, con un inscrito en Festival | suma al club de la inscripción |
| competingclub-38 | Los candidatos a exhibición | muestran el de la inscripción |
| competingclub-39 | La cola, con un combate de exhibición | muestra el de la inscripción |
| competingclub-40 | Los combates del club actual, con uno de exhibición | lista vacía |
| competingclub-41 | Se inicia un torneo de cuatro, con los clubes de las inscripciones cruzados | el sorteo separa por el de la inscripción |
| competingclub-42 | Se inicia con uno sin pesar | `not_weighed_in` muestra el de la inscripción |
| competingclub-43 | Se arma una exhibición de cuatro, con los clubes cruzados | el sorteo separa por el de la inscripción |
| competingclub-44 | Finalizado, un administrador cambia el club después de verse el ranking | el ranking no se mueve |
| competingclub-45 | Finalizado, un administrador cambia el club después de verse los podios | los podios no se mueven |
| competingclub-46 | En curso, un administrador cambia el club después de verse los podios | los podios muestran el nuevo |
| competingclub-47 | Finalizado, el club cambia de nombre | el ranking muestra el nombre nuevo |
| competingclub-48 | En curso, un administrador cambia el club con la pantalla en vivo vista | la pantalla muestra el nuevo |
