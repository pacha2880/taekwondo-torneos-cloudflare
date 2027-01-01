# Por qué el torneo funciona así

Los porqués que venían de la API anterior y siguen valiendo aquí. **Qué** pasa lo dicen las reglas: si algo no coincide, vale `rules/`. Las decisiones de este repo están en [MEMORY.md](MEMORY.md), y lo que falta decidir, en [BACKLOG.md](BACKLOG.md).

## Cuentas y privacidad

- **El correo tiene que estar verificado** antes de crear una cuenta: ahí llegan listas de menores.
- **Un atleta de otra cuenta responde 404**, para no revelar que existe. Si el CI ya está registrado, la familia le pide al organizador que lo vincule: reclamarlo solo con el CI dejaría apropiarse de un menor.
- **Los kilos nunca son públicos**, y un primer pesaje fallido se ve como pendiente hasta que haya un resultado.
- **Los roles se leen de la base en cada pedido:** un cambio vale desde el siguiente.

## Inscripción y pesaje

- **Cada paso del torneo tiene su acción, sin vuelta atrás.** Cambiar el estado a mano escondería condiciones y permitiría saltos.
- **La fecha límite cae antes del día del torneo contado en UTC:** así no hace falta guardar la zona. En Bolivia, lo más tarde es las 19:59 de la víspera.
- **Con inscritos, el torneo no cambia de año:** la edad es el año del torneo menos el de nacimiento, como en World Taekwondo.
- **Las categorías salen de la estructura del torneo**, y grados y edades se guardan como cortes: así no puede haber huecos ni categorías que se pisen. La estructura inicial es la de la convocatoria de la Copa Diamante.
- **Los pesos llevan un decimal como máximo:** 48,05 kg caería entre dos divisiones.
- **El CI se escribe o se declara que no tiene:** hay niños sin CI, y si solo faltara nadie se enteraría. Sin él, la API solo puede avisar de un posible repetido.
- **El club es una entidad, no un texto**, para no repetir nombres mal escritos.

## Combate, medallas y ranking

- **Un reintento no cuenta dos veces:** la mesa carga desde el celular, con mala señal. Por eso `round_number` tiene que ser el que sigue, y repetir el mismo puntaje de poomsae responde 200.
- **Corregir no alarga el plazo:** cuenta desde el resultado original. Si no, cada corrección abriría un plazo nuevo.
- **Quien se retira en la final conserva la plata:** llegó peleando.
- **Cada inscripción guarda el club con el que compite:** si el atleta cambia de club después, un torneo finalizado no cambia su ranking. Desde el pesaje solo un administrador lo mueve (Pacha, 2026-12-30).
- **Una llave de exhibición no suma:** su campeón ya tiene su oro.
- **Los puntos se fijan con el torneo en preparación**, para que el ranking no cambie de reglas en marcha.
- **Poomsae recibe un solo puntaje, sin empates:** los pulsadores del club ya promedian jueces, formas y desempate.
- **Finalizar exige puntaje o ausencia de cada competidor de poomsae.** Sin la marca de ausente, uno que no vino dejaba el torneo sin poder terminar.

## Día del torneo

- **La categoría entera pelea en una sola área**, y la cola va por ronda, para que nadie pelee dos veces seguidas.
- **No hay botón «iniciar» ni marcador en vivo:** la mesa carga cada round al terminarlo. Por eso la hora estimada se calcula al leer.

## Descartado

No se vuelve a proponer salvo que Pacha o Abel lo pidan.

- Inscripción por planilla, porque cada uno se inscribe con su cuenta, e integración con el WordPress del club.
- Categorías por estatura, grados editables, plantillas de categorías con nombre y unir pesos vecinos.
- Editar un round suelto, porque se corrige el combate entero, y una duración de combate por categoría.
- Dos bronces configurables, y un puntaje de desempate aparte en poomsae.
- Un modelo de lenguaje dentro de la aplicación: nada del torneo lo necesita.
- Bloques con hora, o de mañana y tarde: Abel dijo que no (2026-12-31). Alcanza con ordenar edades y poomsae en cada área, y a media mañana una hora ya no se cumple. Está en las tareas 122 a 125.
