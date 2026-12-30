# Correos de cierre: armarlos, enviarlos y reintentarlos

Al cerrar las inscripciones, cada cuenta recibe la lista de sus atletas inscritos y el organizador una copia de todas. Salen por Brevo. Quién puede llamar cada operación está en `rules/access.md`; las alertas, en `rules/alerts.md`.

Los casos con ★ no coinciden con la API anterior a propósito; lo que cambia está al final.

## Los estados de un correo

| Estado | Qué quiere decir |
|---|---|
| `PENDING` | por enviar, o por intentar de nuevo |
| `SENT` | salió |
| `HELD` | retenido: no había servicio de correos al armarlo, o Brevo rechazó la clave |
| `FAILED` | falló 5 veces |

`HELD` y `FAILED` esperan a que un administrador los reintente.

## Lo que hay que configurar

| Variable | Qué lleva |
|---|---|
| `BREVO_API_KEY` | la clave de Brevo, secreta |
| `MAIL_FROM` | quién envía: `Copa Inventada <avisos@torneo.example>`, o solo el correo |
| `ORGANIZER_EMAIL` | quién recibe la copia. Si falta, no hay copia |

Hay servicio de correos si están las dos primeras. Si falta alguna, todo lo demás funciona igual. La clave no sale nunca en una respuesta, un registro o una alerta; tampoco salen en un registro o una alerta el correo ni el nombre de nadie.

## Ver la bandeja: `list_outbox`

Los correos del torneo por `id`, con `id`, `tournament_id`, `account_id` (nulo en la copia del organizador), `to_email`, `subject`, `body`, `status`, `attempts`, `last_error`, `created_at` y `sent_at`.

| Caso | Situación | Resultado |
|---|---|---|
| outbox-01 | Uno de cada estado, guardados en desorden | 200, por `id`, con todos los datos |
| outbox-02 | Ninguno | lista vacía |
| outbox-03 | Otro torneo tiene correos | solo los de este |
| outbox-04 | El torneo no existe | 404 `Torneo no encontrado` |
| outbox-05 | Un usuario con todos los roles menos `ADMIN` | 403 |
| outbox-06 | Sin token | 401 con su cabecera |
| outbox-07 | Un usuario del equipo con rol `ADMIN` | 200 |
| outbox-08 | Torneo en preparación | 200, lista vacía |
| outbox-09 | Un `id` que no es un número | 422 `int_parsing` |

## Reintentar: `retry_outbox`

1. El torneo no existe: 404 `Torneo no encontrado`.
2. No hay servicio de correos: 409 `No hay clave de Brevo configurada`.
3. Los `HELD` y `FAILED` del torneo pasan a `PENDING`, con `attempts` 0 y `last_error` nulo. Los demás no cambian.

Responde 200 con la bandeja entera, y la vuelta que los envía empieza enseguida. No cambia la pantalla en vivo.

| Caso | Situación | Resultado |
|---|---|---|
| retry-01 | Uno retenido, uno fallido y uno enviado | 200: los dos primeros vuelven a `pending`; el enviado queda igual |
| retry-02 | Uno pendiente con 3 intentos | 200, y queda igual |
| retry-03 | Falta `BREVO_API_KEY` | 409, y nada cambia |
| retry-04 | No existe, y falta `BREVO_API_KEY` | 404 |
| retry-05 | Otro torneo tiene uno retenido | sigue retenido |
| retry-06 | La bandeja está vacía | 200, lista vacía, y no se despierta |
| retry-07 | Un usuario con todos los roles menos `ADMIN` | 403, y nada cambia |
| retry-08 | Sin token | 401 con su cabecera |
| retry-09 | Un `id` que no es un número | 422 `int_parsing` |
| retry-10 | Un usuario del equipo con rol `ADMIN` | 200 |
| retry-11 ★ | Está `BREVO_API_KEY` y falta `MAIL_FROM` | 409, el mismo texto |
| retry-12 | El torneo ya terminó | 200 |
| retry-13 | Solo hay enviados | 200, y no se despierta |
| retry-14 | Ya salieron 300 hoy | 200, y despierta a la medianoche UTC |
| retry-15 | Se reintenta, y pasa la vuelta | queda `sent` |

## Cuándo se despierta

La API anterior miraba cada 60 segundos. La nueva pone la alarma del Durable Object en la hora de la próxima vuelta, y ninguna si no hay nada que hacer.

- **Un torneo por cerrar:** a la hora exacta de la fecha límite más próxima, entre los que no están `DRAFT` y no tienen los correos armados. Si ya pasó, ahora.
- **Quedaron pendientes después de una vuelta, o un torneo que no se pudo armar:** un minuto después de que empezó. Si hoy ya salieron 300, a la medianoche UTC. Sin servicio de correos, no despiertan a nadie.
- La alarma se vuelve a calcular después de cada vuelta y de `open_registration`, `close_registration`, `update_tournament` y `retry_outbox`. Que haya pendientes no hace que las tres primeras la adelanten; si la vuelta empieza antes por otro motivo, envía todos los pendientes.
- También al despertar el objeto, si no hay ninguna puesta: así no se pierde un torneo que se abrió antes de que esto existiera. Ahí solo mira los torneos por cerrar, no los correos, porque despierta miles de veces al día. Se prueba en `test/`.
- Pase lo que pase en una vuelta, la próxima queda puesta.

| Caso | Situación | Próxima vuelta |
|---|---|---|
| closing-01 | Se abren las inscripciones | en la fecha límite |
| closing-02 | Un administrador las cierra | ahora |
| closing-03 | Abiertas, se cambia la fecha límite | en la nueva |
| closing-04 | Se le pone una fecha límite más próxima a otro que está en preparación | en la del que ya está abierto |
| closing-05 | Se abre uno, y otro cierra antes | en la del otro |
| closing-06 | Se abre uno, y otro cierra después | en la del que se abre |
| closing-54 | La fecha límite tiene millonésimas de segundo | en el primer milisegundo en que ya venció |
| closing-55 | Un correo falló hace un momento, y se edita la fecha límite de otro torneo | la del reintento no se adelanta |

## La vuelta, primera parte: armar

Entra todo torneo que no está `DRAFT`, con la fecha límite vencida y `closing_emails_queued_at` nulo, por `id`. Cada torneo se arma entero o nada, y si uno falla los demás siguen. Al armarlo, `closing_emails_queued_at` pasa a ser ahora, aunque no salga ningún correo: así se arma una sola vez.

- Un correo por cada cuenta activa dueña de algún atleta inscrito, por `id` de la cuenta. La dueña es la del atleta, no la que lo inscribió.
- Después, si alguna cuenta tiene inscritos y hay `ORGANIZER_EMAIL`, la copia. Lleva también las cuentas inactivas. Los atletas sin cuenta no salen en ningún lado.
- Las inscripciones de una cuenta van por nombre del atleta y después por `id` de la inscripción.
- Nacen `PENDING`, o `HELD` si no hay servicio de correos.

Asunto `Inscritos en <torneo>`, y este texto. Sin nombre, o con el nombre vacío, saluda `Hola,`:

```
Hola <nombre de la cuenta>,

Se cerraron las inscripciones. Estos son tus atletas inscritos:

Torneo: <torneo>
Fecha: <día/mes/año>
Lugar: <lugar>

- <atleta>: <nombre completo de la categoría> (<Combate o Poomsae>)

Si algo no coincide, comunícate con el organizador.
```

La copia: asunto `Copia de los inscritos: <torneo>`, y este texto, con un bloque por cuenta separado por una línea vacía. Sin nombre, `Sin nombre`:

```
Se cerraron las inscripciones.

Torneo: <torneo>
Fecha: <día/mes/año>
Lugar: <lugar>

<nombre de la cuenta> <<correo>>
- <atleta>: <nombre completo de la categoría> (<Combate o Poomsae>)
```

Festival dice `Combate`. **Privacidad:** no llevan CI, fecha de nacimiento, peso ni estatura.

| Caso | Situación | Resultado |
|---|---|---|
| closing-07 | Un milisegundo antes de la fecha límite | nada |
| closing-08 | En la fecha límite exacta | se arma y sale, con todos sus datos |
| closing-09 | Un administrador cerró las inscripciones | se arma y sale |
| closing-10 | Varios atletas y categorías, y la copia | el orden y los textos de arriba |
| closing-11 | Cuenta sin nombre | `Hola,`; en la copia, `Sin nombre` |
| closing-56 | Cuenta con el nombre vacío | igual |
| closing-12 | Una cuenta inactiva y otra activa | la inactiva no recibe, pero sale en la copia |
| closing-13 | Solo una cuenta inactiva | solo la copia |
| closing-14 | Ningún atleta tiene cuenta | ningún correo, y el torneo queda armado |
| closing-15 | A un atleta lo inscribió otra cuenta, que tiene uno sin inscribir | recibe solo la dueña |
| closing-16 | En preparación, con la fecha límite vencida | nada |
| closing-17 | Ya en curso, sin armar | se arma |
| closing-18 | Ya armado | nada |
| closing-19 | Tres torneos: dos vencidos y uno por vencer | los dos vencidos, y despierta para el tercero |
| closing-20 | Falta `BREVO_API_KEY` | quedan `held` y no sale nada |
| closing-21 ★ | Falta `MAIL_FROM` | igual |
| closing-22 | El atleta tiene CI, fecha de nacimiento, peso y estatura | no sale ninguno, tampoco en el registro |
| closing-23 | Pasa otra vuelta | nada más |
| closing-24 | El nombre lleva `<`, `"`, `'` y `&` | en `htmlContent` van escapados |
| closing-25 | Alguien mira la pantalla en vivo | le llega un `snapshot` con `weigh_in` |
| closing-26 ★ | El primero de dos torneos no se puede guardar | el segundo se arma; una alerta, y un minuto después se prueba de nuevo |
| closing-57 ★ | Dos torneos no se pueden guardar | los dos quedan sin armar, con una sola alerta |
| closing-27 | Se armó sin servicio de correos, y después hay | siguen `held` |

## La vuelta, segunda parte: enviar

Los `PENDING` de todos los torneos, por `id`, de a uno. Como mucho 40 por vuelta y 300 por día UTC, contando los que tienen `sent_at` de hoy. Lo que importa es el correo guardado: si la cuenta cambió después, no se mira.

Un `POST` a `https://api.brevo.com/v3/smtp/email`, con la clave en la cabecera `api-key` y este JSON:

| Campo | Qué lleva |
|---|---|
| `sender` | `email` y `name` de `MAIL_FROM`; sin nombre, solo `email` |
| `to` | `[{ "email": <to_email> }]` |
| `subject`, `textContent` | el asunto y el texto |
| `htmlContent` | el texto entre `<p>` y `</p>`, con `&amp;`, `&lt;`, `&gt;`, `&quot;` y `&#x27;`, y `<br>` antes de cada salto de línea |

Se espera 10 segundos como mucho y no se siguen redirecciones, porque la clave iría a otra dirección.

| Respuesta | El correo | La vuelta |
|---|---|---|
| 2xx | `SENT`, con `sent_at` igual al comienzo de la vuelta; `attempts` y `last_error` quedan | sigue |
| 401 o 403 | `HELD`, sin sumar un intento | se corta, con una alerta |
| 429, 5xx o no se pudo llegar | suma un intento | se corta |
| cualquier otra | suma un intento | sigue |

Con el quinto intento pasa a `FAILED`, con una alerta; antes sigue `PENDING`. `last_error` es `Brevo respondió <estado>: ` y el `message` de la respuesta, con la clave cambiada por `[clave oculta]` y 300 caracteres como mucho; `sin detalle` si no trae uno de texto. Si no se pudo llegar, `No se pudo contactar a Brevo`.

Cada fallo se registra como `No salió el correo de cierre <id>: Brevo respondió <estado>`, o `No se pudo contactar a Brevo`. El `message` no va: puede repetir el correo de alguien.

| Caso | Situación | Resultado |
|---|---|---|
| closing-28 | Un 400 entre dos que salen | uno suma un intento, los otros salen |
| closing-29 | Cuarto fallo | sigue `pending` |
| closing-30 | Quinto fallo | `failed`, con una alerta |
| closing-31 ★ | Dos llegan al quinto fallo en la misma vuelta | los dos `failed`, con una sola alerta |
| closing-32 | Sale después de fallar | `sent`, con el intento y el error de antes |
| closing-33 | 401 | `held`; el siguiente ni se intenta |
| closing-34 | 403 | igual |
| closing-35 | 503 | suma un intento; el siguiente ni se intenta |
| closing-36 | 429 | igual |
| closing-37 ★ | No se puede llegar | igual |
| closing-38 | Un 500 en el quinto intento | `failed` con una alerta, y se corta |
| closing-39 | Un error sin `message` | `sin detalle` |
| closing-40 | El `message` repite la clave | `[clave oculta]` |
| closing-41 | Un `message` de 400 caracteres | se guardan 300 |
| closing-42 ★ | Una redirección | falla, como un 400 |
| closing-43 | Retenidos, fallidos y enviados | no se envían |
| closing-44 ★ | 41 pendientes | salen 40, y despierta un minuto después |
| closing-45 ★ | Lo mismo, con otra vuelta | sale el último |
| closing-46 | Hoy salieron 299, el primero a las 00:00 exactas, y hay 2 | sale uno, y despierta a la medianoche UTC |
| closing-47 | Hoy salieron 300 | nada hasta la medianoche UTC, y entonces sale |
| closing-48 | 300 salieron ayer, hasta el último milisegundo | sale |
| closing-49 | Los 300 de hoy son de dos torneos | nada: se cuentan juntos |
| closing-50 | `MAIL_FROM` es solo un correo | `sender` sin `name` |
| closing-51 | Quinto fallo, sin alertas configuradas | `failed` igual |
| closing-52 | Hay pendientes y ya no hay servicio de correos | siguen `pending`, y no se despierta |
| closing-53 | De dos torneos, guardados en desorden, uno con el correo de antes | por `id`, y al correo guardado |

Que se espere 10 segundos se prueba en `test/`.

## En qué se aparta de la API anterior

- **40 correos por vuelta** (closing-44, closing-45): los enviaba todos. El plan gratis de Cloudflare corta en 50 pedidos afuera por vuelta.
- **Falta `MAIL_FROM`** (closing-21, retry-11): el servidor no arrancaba.
- **No se puede llegar** (closing-37): agregaba entre paréntesis el nombre de un error de Python.
- **Una redirección** (closing-42): la daba por enviada, y el correo se perdía.
- **Dos agotan sus intentos juntos** (closing-31): mandaba una alerta por cada uno. El servicio de alertas las junta igual, y así no gastan pedidos.
- **Un `message` que no es un texto:** guardaba el número, o `None`.
- **Vuelve el servicio de correos:** los pendientes salían solos al reiniciar el servidor. Ahora esperan un `retry_outbox` o la próxima vuelta; ocurre solo si se quitó la clave con correos a medio enviar.
- **No se puede guardar** (closing-26, closing-57): el caso usa un `ORGANIZER_EMAIL` de más de 254 caracteres. La base de producción de la API anterior también lo rechaza; la de sus pruebas, no.
