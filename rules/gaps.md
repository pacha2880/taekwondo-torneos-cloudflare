# Vacíos: casos que nadie había definido

La columna «Hoy» es lo que hace la API anterior. Mientras Pacha no decida otra cosa, vale lo de hoy: es lo que el juez compara. Una decisión nueva pasa a la regla que le toca, con su caso.

## Importan en el piloto

| Vacío | Situación | Hoy | Propuesta |
|---|---|---|---|
| gap-a | Un único inscrito gana por no tener rival, en puntos del ranking | suma `points_without_fight`; quien es campeón de una llave por descalificación del rival suma `points_gold` | dejarlo |
| gap-b | En una llave se retiraron los dos semifinalistas que perdieron | el bronce es para el que se retiró ante el campeón | dejarlo |
| gap-c | Dos clubes empatan en puntos, oros, platas y bronces | va antes el primero por nombre, y la respuesta no dice que empataron | dejarlo |
| gap-d | Nombres con tilde o minúscula al ordenar | `Zorros`, `aguila`, `Águila` | orden del español: `aguila`, `Águila`, `Zorros` |
| gap-e | Quién va de rojo y quién de azul en la primera ronda | al azar | dejarlo |

## Importan después del piloto

| Vacío | Situación | Hoy | Propuesta |
|---|---|---|---|
| gap-f | Se crea «tigres x» y ya existe «Tigres X» | se aceptan los dos | rechazar el segundo |
| gap-g | Se corrige un resultado ya cargado | los rounds quedan firmados por quien corrige; quién los cargó queda en el historial | dejarlo |
| gap-h | Se borra un área con el torneo en curso | se puede si queda otra área y no tiene un combate con rounds; su cola se reparte | dejarlo |
| gap-i | Hay «Exhibición 1» y «Exhibición 2», se borra la 1 y se crea otra sin nombre | se llama «Exhibición 3» | dejarlo |
| gap-k | Un error inesperado del servidor (500) | texto en inglés: `Internal Server Error` | un `detail` en español, como los demás errores |
| gap-j | Un método que la ruta no acepta | en `/matches/{id}/forfeit` solo menciona uno de los dos que acepta | mencionar los dos |

## Entrar y equipo

| Vacío | Situación | Hoy | Propuesta |
|---|---|---|---|
| gap-l | Prueban contraseñas una tras otra en `login` | no hay tope. En Cloudflare pesa más: cada intento ocupa unos 0,2 s la única base, así que unos 5 por segundo frenan todo el torneo | un tope por conexión antes de llegar a la base, con un 429; Cloudflare tiene uno propio, aproximado |
| gap-m | Se crea « mesa1 », o un nombre que es solo un espacio | se acepta tal cual, y para entrar hay que escribir los espacios | recortar y rechazar el vacío, como ya se hace con clubes y atletas |
| gap-n | Se le cambia la contraseña a alguien que ya entró | su token sigue valiendo hasta 8 horas | dejarlo: para cortarlo ya, se lo desactiva |
| gap-o | Nombres que solo se diferencian en la mayúscula de una letra con tilde: `Ñandú` y `ñandú` | con Postgres, que es lo que usa el servidor, se rechaza el segundo con el mismo 409. La grabación corre en SQLite, que no iguala esas letras y lo acepta: ni un caso ni el juez lo muestran | rechazarlo, como con Postgres |
| gap-p | Un 422 al crear o editar un usuario | el error repite en `input` lo que llegó: la contraseña si es corta o larga, o el cuerpo entero si falta otro campo. Solo lo ve quien lo envió | dejarlo |
| gap-q | Un texto con medio emoji, `"\ud800"` | error 500 | 422 `string_type`, `Tiene que ser un texto` |
| gap-r | Un formulario `multipart` roto en `login` | 400 con el texto en inglés | 400 `No se pudo leer el formulario` |
| gap-u | En `login`, `username` o `password` llega como archivo | 422 `string_type`, con datos internos del servidor en `input` | el mismo 422, con `input` en `null` |
| gap-s | `Content-Type` del formulario en mayúsculas | sin `charset` vale; con `charset`, 422 como si faltaran los campos | que valga siempre |
| gap-t | Un usuario del equipo creado en la API anterior quiere entrar en la nueva | no se puede: su contraseña está en argon2, que Cloudflare no tiene. En producción no hay ninguno, porque la 0.10.0 no tiene equipo | crearlos de nuevo |
