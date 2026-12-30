# El servicio

## Está en marcha y qué versión: `health_check`

`GET /health`, sin token. Comprueba que la base abre y responde 200 con `status`, siempre `ok`, y `version`, la versión publicada.

La versión es `1.0.0-beta.<número>`: el número es la cantidad de commits de `main`, así que crece solo en cada publicación. La primera parte está en `package.json`. `beta` quiere decir que sigue la migración: cuando esta API reemplace a la anterior se decide cómo sigue la cuenta. Fuera de lo publicado vale `local`.

Pacha pidió el 2026-12-30 que la versión avance con la migración. La API anterior tiene el mismo campo, con su propio número.

| Caso | Situación | Resultado |
|---|---|---|
| health-01 ★ | Sin token | 200 con `status` `ok` y la versión |
| health-02 ★ | Con un token inválido | 200: no se mira |
