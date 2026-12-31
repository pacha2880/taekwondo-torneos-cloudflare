# Vacíos: casos que nadie había definido

La columna «Hoy» es lo que hace la API anterior. Mientras Pacha no decida otra cosa, vale lo de hoy: es lo que el juez compara. Una decisión nueva pasa a la regla que le toca, con su caso.

## Importan en el piloto

| Vacío | Situación | Hoy | Propuesta |
|---|---|---|---|
| gap-d | Nombres con tilde o minúscula al ordenar | `Zorros`, `aguila`, `Águila` | orden del español: `aguila`, `Águila`, `Zorros` |

## Importan después del piloto

| Vacío | Situación | Hoy | Propuesta |
|---|---|---|---|
| gap-f | Se crea «tigres x» y ya existe «Tigres X» | se aceptan los dos | rechazar el segundo |
| gap-k | Un error inesperado del servidor (500) | texto en inglés: `Internal Server Error` | un `detail` en español, como los demás errores |
| gap-o | Dos grupos o dos divisiones cuyo nombre solo cambia en una mayúscula o una tilde: `Novatos` y `novatos` | se aceptan los dos | rechazar el segundo |
| gap-p | Dos atletas con el mismo nombre, en quién encaja | el orden no está definido; en la grabación va antes el de `id` menor | el de `id` menor |
| gap-q | Un peso de 0 o negativo, o una fecha de nacimiento futura o de hace siglos | se aceptan, y puede encajar: un peso de 0 entra en la categoría más liviana y quien nació hace siglos, en la última división; solo quien nace después del año del torneo no encaja en ninguna | rechazar un peso de 0 o menos y una fecha futura |
| gap-s | Un cambio afecta varias inscripciones: en qué orden salen | no está definido; en la grabación, por el `id` de la categoría que tenían | el de la grabación |
| gap-t | Dos atletas con el mismo nombre, al ver los atletas | el orden no está definido; en la grabación va antes el de `id` menor | el de `id` menor |
| gap-x | Un peso imposible en la balanza, como 400 kg | se acepta; en una categoría sin máximo queda habilitado | rechazar más de 300 kg |
| gap-z | Se crea «área 1» y ya existe «Área 1» en el torneo | se aceptan las dos | rechazar la segunda |
| gap-aa | Se borra un área con un combate suelto de una categoría que tiene otra área | la categoría pasa al área que recibe ese combate, aunque el resto de sus combates siga donde estaba | que la categoría conserve la suya |
| gap-ae | Se registra un retiro, se borra el área de ese combate y se deshace el retiro | el combate vuelve a estar pendiente pero sin área: no sale en ninguna cola, no se puede mover y asignar el área a su categoría no lo toma. Se puede pelear igual | que al deshacer vuelva al final de la cola del área de su categoría |
| gap-am | La final se ganó sin pelear, y se corrige quién ganó la semifinal | no se puede: responde que el combate siguiente ya se peleó, aunque no fue así | poder corregirlo, y que el nuevo gane la final |
| gap-as | El único competidor de una categoría de poomsae no llega a ningún mínimo | no lleva medalla, pero en la premiación sale con lugar 1 | que salga sin lugar, para que nadie le entregue un oro |
| gap-ax | Brevo está caído más de unos minutos | cada minuto gasta un intento del primer correo pendiente: a los 5 queda `failed` y sigue el próximo | esperar más entre un intento y otro |
| gap-bg | Una familia le cambia el club a su atleta con el torneo en curso o finalizado | se puede, y el ranking pasa los puntos al club nuevo | que solo un administrador lo cambie desde que empieza el pesaje |

## Decididos: se dejan como hoy

Pacha revisó la lista el 2026-12-31 y los cerró. No se vuelven a preguntar; «Cómo queda» vale como «Hoy».

| Vacío | Situación | Cómo queda | Por qué |
|---|---|---|---|
| gap-a | Un único inscrito gana por no tener rival, en puntos del ranking | suma `points_without_fight`; quien es campeón de una llave por descalificación del rival suma `points_gold` | |
| gap-b | En una llave se retiraron los dos semifinalistas que perdieron | el bronce es para el que se retiró ante el campeón | |
| gap-c | Dos clubes empatan en puntos, oros, platas y bronces | va antes el primero por nombre, y la respuesta no dice que empataron | |
| gap-e | Quién va de rojo y quién de azul en la primera ronda | al azar | |
| gap-g | Se corrige un resultado ya cargado | los rounds quedan firmados por quien corrige; quién los cargó queda en el historial | |
| gap-h | Se borra un área con el torneo en curso | se puede si queda otra área y no tiene un combate con rounds; su cola se reparte | |
| gap-i | Hay «Exhibición 1» y «Exhibición 2», se borra la 1 y se crea otra sin nombre | se llama «Exhibición 3» | |
| gap-l | Dos torneos con la misma fecha, al listar | va antes el de `id` menor | así lo muestra la grabación |
| gap-m | Se cambia el nombre, el lugar o la fecha de un torneo en curso o finalizado | se puede, si con inscritos no pasa a otro año | |
| gap-n | Un torneo con una fecha que ya pasó, o una hora de inicio de otro día que el del torneo | se aceptan | |
| gap-r | A un descalificado por peso le cambian el peso y pasa a otra categoría | queda sin pesar: puede pesarse de nuevo | solo lo hace un administrador, y lo confirma |
| gap-u | Dos atletas que parecen el mismo | se guardan los dos y la respuesta avisa; si los dos tienen CI, no avisa | |
| gap-v | A un descalificado por peso lo retiran y lo inscriben de nuevo, o lo pasan a otra categoría | queda sin pesar: puede pesarse de nuevo | solo lo hace un administrador |
| gap-w | Se borra el pesaje de quien ya no entró dos veces | se puede, y empieza de cero; no queda registro de los pesos ni de quién lo borró | |
| gap-y | El peso de la balanza es muy distinto del declarado | no se avisa y el declarado no cambia | |
| gap-ab | Con el torneo en curso, se le quita el área a una categoría | sus combates siguen en la cola donde estaban | |
| gap-ac | La hora estimada de un combate ya pasó | sale igual: no se compara con la hora de ahora | |
| gap-ad | Un combate se mueve a otra área y luego se asigna a su categoría el área que ya tenía | no cambia nada: el combate no vuelve | se mueve a mano |
| gap-ag | Se carga un round de un combate que nadie llamó ni inspeccionó | se acepta, y la fase queda como estaba | la inspección no frena la mesa |
| gap-ah | Se llama a un atleta que ya está llamado o peleando en otro combate | se acepta y no avisa | lo ve la mesa |
| gap-ai | Se deshace el llamado de un combate ya inspeccionado | se borran las dos marcas y no queda registro | |
| gap-aj | Dos combates en curso en la misma área | la pantalla muestra como actual el primero de la cola; el otro sale entre los siguientes | |
| gap-ak | Con la pantalla abierta, vence la fecha límite de inscripción y nadie guarda nada | llega `weigh_in` cuando se arman los correos de cierre, en menos de un minuto (closing-25) | |
| gap-al | Se le quita el permiso a un `ADMIN` que tiene abierta la pantalla de un torneo en preparación | la sigue viendo hasta 30 minutos | no trae ningún dato privado |
| gap-an | Se corrige a retiro un combate donde el ganador ya tenía los rounds para ganar | se acepta, y después ese retiro no se puede deshacer | se corrige de nuevo |
| gap-ao | Se corrige sin cambiar nada | se acepta, y queda en la bitácora | |
| gap-ap | Quien ya peleó una exhibición | sigue siendo candidato, y puede entrar en otra | |
| gap-aq | Se pelea una exhibición, se corrige a retiro sin rounds y se borra la llave | se puede, y se borra también la bitácora, donde quedaban esos rounds | solo lo hace un administrador |
| gap-ar | Dos llaves de exhibición con el mismo nombre | se aceptan | |
| gap-at | Se entrega un premio, y después se corrige el resultado | sigue entregado, aunque su lugar sea otro, y nada avisa | la mesa lo ve en la lista |
| gap-au | Se borra un puntaje de poomsae y la mesa carga otro | empieza un plazo nuevo para corregir | solo un administrador lo borra |
| gap-av | Se corrige un puntaje de poomsae sin cambiarlo | se acepta, y queda en la bitácora | |
| gap-aw | El acta de una categoría de poomsae | no hay: responde 422 | la clasificación ya trae los datos |
| gap-bb | Se reintenta varias veces seguidas con Brevo caído | cada vez empieza una vuelta y gasta un intento del primer pendiente; la API anterior esperaba hasta un minuto | lo hace un administrador a propósito |
| gap-ay | Un correo salió y el servidor se corta antes de anotarlo | sale de nuevo | repetido es mejor que perdido |
| gap-az | Se inscribe o se retira a alguien después del cierre | nadie recibe otro correo | |
| gap-ba | Un torneo termina sin que se hayan entregado los premios | se puede finalizar, y se siguen entregando | |
| gap-bc | Se vincula un atleta que era de otra cuenta | pasa sin avisar, y la cuenta anterior deja de verlo | lo hace un administrador a propósito |
| gap-bd | Se vinculan atletas a una cuenta que ya tiene 200 | se puede; la familia no puede crear más hasta bajar de 200 | |
| gap-be | Una familia prueba un CI, o un nombre con su fecha de nacimiento | el 409 o `similar_athlete_ids` le dicen que alguien así ya está registrado, sin decir quién | hace falta una cuenta verificada, y no sale ningún dato |
| gap-bf | Una familia borra su usuario de Firebase y entra de nuevo con el mismo correo | es otra cuenta, sin sus atletas | el administrador los vincula |
