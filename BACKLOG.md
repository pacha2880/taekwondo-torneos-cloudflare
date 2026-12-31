# Sin decidir

Dudas e ideas que venían de la API anterior. No son tareas: ninguna se empieza sin el sí de Pacha. Si dice que sí, se escribe su tarea en `tasks/` y se borra de aquí; si dice que no, pasa a «Descartado» de [DECISIONS.md](DECISIONS.md). Los casos que las reglas no definían están en [rules/gaps.md](rules/gaps.md).

## Reglas del torneo en duda

Hoy funciona como dice la columna «Hoy», y eso vale mientras no se decida otra cosa. **A** cambia un resultado o complica un torneo real, **M** molesta, **B** es menor.

| | Situación | Hoy | Propuesta |
|---|---|---|---|
| A | Un niño inscrito en Festival no viene | su club suma igual `points_festival`, 7 por defecto: con 30 niños le gana a uno con 4 campeones | marcar la asistencia, y confirmar los 7 puntos con Abel |
| A | Se finaliza el torneo apenas termina la última final | se puede, y ya nadie puede corregir ese resultado aunque siga dentro de `correction_window_minutes` | responder 409 hasta que venza ese plazo, salvo que se fuerce |
| M | En la inspección se descubre que un atleta está en la categoría equivocada | con el torneo en curso no se puede mover | moverlo y sortear de nuevo, mientras nadie haya peleado en esa llave |
| M | Expulsan a un atleta por conducta con rounds ya cargados | es `disqualification`, igual que perder por faltas, y puede llevar medalla | un motivo «expulsión» que lo saque del podio |
| M | Dos compañeros de club en la misma llave | el sorteo los separa solo en la primera ronda, y los pases directos van a los clubes con más gente | separarlos por mitades y cuartos, y dar los pases al azar |
| M | Un round termina empatado y lo deciden los jueces | 422: la mesa tiene que cargar un punto de diferencia que no existió | aceptar el empate diciendo quién ganó por superioridad |
| A | En Festival las llaves se van creando durante el torneo | no tiene llaves ni combates: el sistema solo guarda la lista de inscritos | que la mesa elija a los niños que están y arme un combate, como en exhibición. Falta que Abel diga si se anota quién ganó. Con eso, quien peleó asistió, y sirve para la primera fila |
| M | Un atleta compite en poomsae y en combate | poomsae y Festival no ocupan tiempo de área: las horas estimadas salen adelantadas y lo pueden llamar a la vez en dos lugares | sin propuesta |
| M | Un atleta está en dos torneos abiertos y cambia su peso para uno | el peso declarado es uno solo: también puede cambiar su categoría en el otro | sin propuesta |
| B | Se edita a un atleta después de un torneo | sus torneos finalizados muestran los datos nuevos; el club lo arregla la tarea 112 | sin propuesta |
| B | El torneo dura más de un día, o tiene más de un pesaje | no se puede cargar así | sin propuesta |
| B | Poomsae con varias rondas | hay un solo puntaje, sin rondas de corte ni orden de salida | sin propuesta |
| B | Nombre, club y «descalificado» de un menor | se ven sin token | revisarlo con la ley boliviana |

## Funciones

Pedidas:

- Foto de perfil, que solo vean la cuenta y el administrador. La idea era guardarla en Cloudflare R2.
- Reglamento público.
- Fotos del torneo, con consentimiento por los menores.
- Un PDF adjunto a la inscripción, como en el formulario que el club ya usa.

Sin pedido:

- Categoría, inscritos y llave en una sola respuesta, si el frontend lo necesita.
- Cabezas de serie por ranking, protestas, registro de llegada, quién pesó y cuándo, duplicar un torneo, y exportar todo a CSV por si se corta internet.
- Que algo externo avise si la API deja de responder: hoy las alertas salen de la misma API.
