# Iniciar un torneo

Operación `start_tournament`. Todo pasa junto o no pasa nada.

## Estado del torneo

`DRAFT` → `REGISTRATION_OPEN` → `WEIGH_IN` → `IN_PROGRESS` → `FINISHED`, sin vuelta atrás.

`WEIGH_IN` no se guarda: un torneo guardado como `REGISTRATION_OPEN` está en pesaje desde el instante exacto de `registration_deadline`.

| Caso | Estado al iniciar | Resultado |
|---|---|---|
| start-01 | No existe | 404 `Torneo no encontrado` |
| start-02 | `IN_PROGRESS` | 409 `El torneo ya empezó` |
| start-03 | `FINISHED` | 409 `El torneo ya empezó` |
| start-04 | `DRAFT` | 409 `El torneo solo se inicia desde el pesaje` |
| start-05 | Un milisegundo antes de la fecha límite | 409, el mismo texto |
| start-06 | En el instante exacto de la fecha límite | 200 y pasa a `IN_PROGRESS` |
| start-17 | `REGISTRATION_OPEN` antes de la fecha límite, con un inscrito `PENDING` y otro `FAILED_FIRST` | 409, y las inscripciones quedan igual |
| start-18 | `IN_PROGRESS`, con un inscrito `PENDING` y otro `FAILED_FIRST` | 409, y las inscripciones quedan igual |

## 1. Se cierra el pesaje

| Caso | Estado de la inscripción | Queda |
|---|---|---|
| start-07 | `PENDING` | `NO_SHOW`, y entra en `not_weighed_in` |
| start-08 | `FAILED_FIRST` o `SECOND_ALLOWED` | `DISQUALIFIED`, sin entrar en la lista |

Los demás estados quedan igual.

Desde aquí, **descalificado** es quien quedó `DISQUALIFIED` o `NO_SHOW`; los demás están **habilitados**.

**start-09:** `not_weighed_in` va ordenado por nombre completo de la categoría, nombre del atleta e id de la inscripción. Los textos se ordenan según [data.md](data.md).

## 2. Se sortean las llaves

Lleva llave toda categoría de combate con 2 inscritos o más, contando a los descalificados. Se crean por id de categoría. El sorteo está en [draw.md](draw.md).

| Caso | Categoría | Llave |
|---|---|---|
| start-10 | Combate con un solo inscrito, o ninguno | no |
| start-11 | Poomsae con 2 inscritos | no |
| start-12 | Festival con 2 inscritos | no |

## 3. Se reparten los combates en las áreas

Solo cuentan los combates `PENDING` al terminar el sorteo. Los que nacen terminados quedan con `area_id` y `queue_position` nulos.

1. **start-13:** una categoría que ya tenía área se queda en ella, y sus combates cuentan como carga de esa área.
2. Las que no tenían se reparten de la que tiene más combates a la que tiene menos; con igual cantidad, primero el id menor. Cada una va entera al área con menos carga; con igual carga, al área de id menor. Se guarda en `area_id` de la categoría.
3. **start-15:** una categoría sin combates pendientes no recibe área.
4. **start-14:** en cada área la cola se numera desde 1, por ronda, después por id de categoría y después por `slot`.

| Caso | En la misma área | Cola |
|---|---|---|
| start-16 | Dos categorías de 4 inscritos | las cuatro peleas de la ronda 1 y después las dos finales |

## Respuesta

El torneo ya iniciado, con los campos del contrato, más `not_weighed_in`.
