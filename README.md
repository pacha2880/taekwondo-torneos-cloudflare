# Torneos de taekwondo en Cloudflare

## Para avanzar

Abre una sesión de Claude en este repo, en la nube o en tu computadora, y escribe:

> Avanza en el proyecto

La sesión lee aquí todo lo que necesita: termina lo que haya quedado a medias o hace la siguiente tarea, y no para hasta que esté publicada. Abre una por tarea y espera a que termine antes de abrir otra.

Si el repo no aparece en la lista, dale acceso a la app de Claude en GitHub: *Settings → Applications → Claude → Configure*. La tarea 11 necesita además el repo `taekwondo-tournament-manager`.

Solo te va a preguntar si hay que cambiar una regla del torneo. Las decisiones que tomes quedan en [MEMORY.md](MEMORY.md) y los grupos que faltan, en [GROUPS.md](GROUPS.md).

## Para arreglar algo

> Arregla este bug: (qué hiciste, qué esperabas, qué pasó)

La sesión primero prueba el error y después lo corrige.

## La cuenta de Cloudflare

Ya está lista: GitHub guarda `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`. Solo si el token deja de servir:

1. En https://dash.cloudflare.com/profile/api-tokens, *Create token* y la plantilla *Edit Cloudflare Workers*.
2. Borra *Zone policy*, elige tu cuenta en *Account policy*, sigue con *Continue to summary* y *Create Token*.
3. En GitHub, *Settings → Secrets and variables → Actions*, reemplaza `CLOUDFLARE_API_TOKEN`.

## Lo que decides tú

[rules/gaps.md](rules/gaps.md) tiene los casos que nadie había definido. Ninguno frena las tareas.
