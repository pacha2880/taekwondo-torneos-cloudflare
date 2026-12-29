# Torneos de taekwondo en Cloudflare

## Para avanzar

Abre una sesión de Claude en la nube con este repo y escribe:

> Haz la siguiente tarea de tasks/

Si el repo no aparece en la lista, dale acceso a la app de Claude en GitHub: *Settings → Applications → Claude → Configure*.

Cada tarea termina sola: prueba, revisa, se une y se publica. Abre una sesión por tarea y espera a que termine antes de abrir otra, porque cada una usa lo que dejó la anterior.

La tarea 11 prepara operaciones nuevas mirando la API anterior: abre esa sesión con los dos repos, este y `taekwondo-tournament-manager`. Al final te pide mirar las reglas y poner la etiqueta `cambia-reglas`. Los grupos que faltan están en [GROUPS.md](GROUPS.md).

## Para arreglar algo

> Arregla este bug: (qué hiciste, qué esperabas, qué pasó)

La sesión deja un PR que primero prueba el error y después lo corrige. Mira el caso nuevo; si dice lo que quieres que pase, ponle la etiqueta `cambia-reglas` y se une solo.

## Lo que haces tú, una sola vez

1. Crea una cuenta gratis en https://dash.cloudflare.com/sign-up.
2. En Cloudflare, *Mi perfil → API Tokens → Create Token*, con la plantilla *Edit Cloudflare Workers*.
3. En GitHub, *Settings → Secrets and variables → Actions*, guarda dos secretos: `CLOUDFLARE_API_TOKEN` con esa clave y `CLOUDFLARE_ACCOUNT_ID` con el número de cuenta.

Hasta entonces todo se prueba igual y el paso de publicar se saltea con un aviso.

## Lo que decides tú

[rules/gaps.md](rules/gaps.md) tiene los casos que nadie había definido. Ninguno frena las tareas.
