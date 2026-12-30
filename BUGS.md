# Bugs encontrados

Una fila por bug, la más nueva arriba. Lo importante es la tercera columna: qué hueco tenían las pruebas.

| Fecha | Qué pasaba | Por qué las pruebas no lo vieron | Casos agregados |
|---|---|---|---|
| 2026-12-30 | Iniciar sesión con un `multipart/form-data` de cuerpo vacío respondía 400 `No se pudo leer el formulario`, en lugar del 422 que dice qué campos faltan | login-16 manda el cuerpo vacío solo con el otro tipo de formulario, y ninguna partida usa `multipart/form-data` vacío | Ninguno: la regla ya estaba escrita. Cuatro pruebas en `test/login.test.ts` |
| 2026-12-30 | Se podían crear los usuarios `ΟΔΟΣ` y `οδοσ`, que solo se diferencian en las mayúsculas. Al pasar a minúsculas, JavaScript convierte la sigma del final en otra letra, `ς` | Los casos usan letras sin acento y `Ñandú`, donde pasar a minúsculas no depende del lugar de la letra | Ninguno: la regla ya estaba escrita. Siete pruebas en `test/create_team_user.test.ts` |
| 2026-12-30 | Un cuerpo con un `Content-Type` que solo se parece al de JSON, como `application/json-seq` o `application/json, text/plain`, se leía como JSON. La expresión que lo mira se conformaba con que la palabra `json` terminara ahí | validation-27 solo prueba el pedido sin `Content-Type`, y las partidas grabadas mandan siempre `application/json` | Ninguno: la regla ya estaba escrita. Doce pruebas en `test/access_and_validation.test.ts` |
| 2026-12-30 | Al iniciar un torneo, `not_weighed_in` ponía una categoría con un emoji en el nombre antes que otra con letras de ancho completo, como `Ａ`. JavaScript compara los textos por mitades de emoji, no por el código de cada letra como pide `rules/data.md` | Los casos y las partidas usan nombres con tildes y mayúsculas, donde los dos órdenes coinciden | Ninguno: la regla ya estaba escrita. Cuatro pruebas en `test/start_tournament.test.ts` |
| 2026-12-29 | En Windows, `npm run cases` y `npm run judge` terminaban con error y sin decir por qué | El CI solo corre en Linux, donde `npx` sí se puede lanzar así; y el error de lanzar no se mostraba | Ninguno: es la herramienta, no la API. Se comprobó a mano en Windows |
