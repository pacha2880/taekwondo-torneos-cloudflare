# Cómo se opera

Para quien mantiene el proyecto. Qué es y cómo está hecho está en [README.md](README.md).

## Para avanzar

Abre una sesión de Claude en este repo, en la nube o en tu computadora, y escribe:

> Avanza en el proyecto

La sesión lee aquí todo lo que necesita: termina lo que haya quedado a medias o hace la siguiente tarea, y no para hasta que esté publicada. Abre una por tarea y espera a que termine antes de abrir otra.

Si el repo no aparece en la lista, dale acceso a la app de Claude en GitHub: *Settings → Applications → Claude → Configure*. Las tareas que preparan un grupo necesitan además el repo `taekwondo-tournament-manager`.

Solo te pregunta lo que no puede decidir sola, como cambiar una regla del torneo. Lo que decidas queda en `rules/` o en [MEMORY.md](MEMORY.md). Lo que falta para reemplazar la API anterior está en [CONTRACT.md](CONTRACT.md).

## Para arreglar algo

> Arregla este bug: (qué hiciste, qué esperabas, qué pasó)

La sesión primero prueba el error y después lo corrige.

## Reiniciar los datos

Mientras se hacen pruebas, la API publicada se puede dejar vacía o con cinco torneos inventados, uno en cada etapa. **Borra todo lo publicado y no se puede deshacer:** torneos, clubes, atletas, equipo y cuentas de las familias.

1. Abre https://github.com/pacha2880/taekwondo-torneos-cloudflare/actions/workflows/reset_data.yml, que en *Actions* se llama «Reiniciar los datos».
2. Toca *Run workflow* y deja *Branch: main*.
3. En «Cómo dejar la base publicada», elige `con datos de prueba` o `vacía`. Con `solo mirar` no se borra nada: dice cuántas filas hay de cada cosa.
4. En «Escribe BORRAR para borrar todo lo publicado. No se puede deshacer», escribe `BORRAR`.
5. Toca el botón verde *Run workflow*.

Tarda unos minutos. Al terminar, la página de esa corrida dice qué había y cuántos torneos quedaron. Si falla, se puede volver a correr. Espera a que no haya un CI de `main` esperando su turno: GitHub guarda un solo lugar en la fila, y el último que llega saca al otro.

Después no hace falta cerrar nada: la clave que abre la ruta se inventa en cada corrida y se borra al final. Si falla el paso «Cerrar la ruta», vuelve a correrlo con `solo mirar`.

**Antes del primer torneo de verdad**, quita `TEST_DATA` de `wrangler.jsonc`: el botón deja de funcionar y la API también se niega.

### En tu computadora

1. Crea el archivo `.dev.vars`, que git no sube, con dos valores inventados:

   ```sh
   SECRET_KEY=una-clave-larga-inventada-para-esta-computadora
   ADMIN_PASSWORD=una-clave-local
   ```

2. Levanta la API: `npm run dev`. Queda en http://localhost:8787/docs.
3. En otra terminal, `npm run seed`: borra la base local y carga los cinco torneos.
4. Entra con el usuario `admin` y la clave que pusiste en `ADMIN_PASSWORD`.

Antes de correr las pruebas, borra `.dev.vars`: su clave pisa la de las pruebas.

## La cuenta de Cloudflare

Ya está lista: GitHub guarda `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`. Solo si el token deja de servir:

1. En https://dash.cloudflare.com/profile/api-tokens, *Create token* y la plantilla *Edit Cloudflare Workers*.
2. Borra *Zone policy*, elige tu cuenta en *Account policy*, sigue con *Continue to summary* y *Create Token*.
3. En GitHub, *Settings → Secrets and variables → Actions*, reemplaza `CLOUDFLARE_API_TOKEN`.

## Las alertas

Los errores 500 y cada versión nueva avisan a Telegram a través de `pacha-hub`, cuando GitHub tiene los secretos `ALERTS_URL` y `ALERTS_KEY`. El CI los pasa a Cloudflare al publicar: no se cargan en otro lado. Sin ellos no se manda nada y todo lo demás funciona. Para apagarlas después hay que borrarlos en los dos lados: Cloudflare conserva los suyos.

La clave es propia de este servidor. Se crea en el repo `pacha-hub`, con el cliente `taekwondo-cloudflare` y el canal `alertas-tkd`.

## Los correos de cierre

**Están apagados a propósito** (2026-12-31): la familia verá en la página que su atleta está inscrito, cuando el frontend lo haga ([CONTRACT.md](CONTRACT.md)). El porqué está en [MEMORY.md](MEMORY.md). Al cerrar las inscripciones los correos se arman igual, pero quedan retenidos en la bandeja y no sale ninguno. Todo lo demás funciona.

Para activarlos, lee antes la fila «Si algún día se activan los correos» de [MEMORY.md](MEMORY.md): hay cosas que programar primero. Salen por Brevo cuando GitHub tiene los secretos `BREVO_API_KEY` y `MAIL_FROM` (un remitente verificado en Brevo), los dos; con uno solo no sale nada y el CI avisa. `ORGANIZER_EMAIL` es optativo: con él, el organizador recibe una copia. El CI los pasa a Cloudflare al publicar. Para apagarlos después hay que borrarlos en los dos lados, como las alertas.

## Las familias

Entran con Firebase, no con usuario y contraseña de esta API. Para eso GitHub necesita el secreto `FIREBASE_PROJECT_ID`: el id del proyecto de Firebase que usa la aplicación, el mismo que tiene la API anterior. El CI lo pasa a Cloudflare al publicar. Sin él, ninguna familia puede entrar y todo lo demás funciona.

## La documentación de la API

Está en https://taekwondo-torneos.pacha2881.workers.dev/docs, y para leerla sin probar nada, en `/redoc`. Para probar lo que pide token: *Authorize*, usuario y contraseña, y *Try it out* en la operación. Lo que se prueba ahí se guarda en la API publicada.

El contrato sale de `contract/openapi.json` al publicar. Para subir de versión Swagger UI o ReDoc, cambia en `public/` la versión y su `integrity`: `curl -s <dirección> | openssl dgst -sha384 -binary | base64 -w0`. Después ábrelas en un navegador: responden 200 aunque salgan en blanco. ReDoc se queda en la línea 2, la que usaba la anterior: la 3 no carga como script común y manda datos de uso a Redocly (2027-01-01).

## Las páginas web que la usan

Desde un navegador solo puede usarla el frontend, `https://taekwondo-tournament-web.vercel.app`. Para sumar otra, agrégala a `CORS_ORIGINS` en `wrangler.jsonc`, separada por una coma.

## Lo que decides tú

[rules/gaps.md](rules/gaps.md) tiene los casos que nadie había definido. Ninguno frena las tareas.
