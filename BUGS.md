# Bugs encontrados

Una fila por bug, la más nueva arriba. Lo importante es la tercera columna: qué hueco tenían las pruebas.

| Fecha | Qué pasaba | Por qué las pruebas no lo vieron | Casos agregados |
|---|---|---|---|
| 2026-12-30 | En un 422, un número de 16 cifras o más volvía en `input` con otras cifras: `12345678901234567890` salía como `12345678901234567000`. `rules/validation.md` pide devolverlo tal como llegó | Ningún caso ni partida envía un número tan grande, y tanto los casos como el juez leen la respuesta con `JSON.parse`, que redondea igual los dos lados | Ninguno: la regla ya estaba escrita. Cinco pruebas en `test/access_and_validation.test.ts`, que miran el texto de la respuesta |
| 2026-12-29 | En Windows, `npm run cases` y `npm run judge` terminaban con error y sin decir por qué | El CI solo corre en Linux, donde `npx` sí se puede lanzar así; y el error de lanzar no se mostraba | Ninguno: es la herramienta, no la API. Se comprobó a mano en Windows |
