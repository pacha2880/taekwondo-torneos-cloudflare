# Bugs encontrados

Una fila por bug, la más nueva arriba. Lo importante es la tercera columna: qué hueco tenían las pruebas.

| Fecha | Qué pasaba | Por qué las pruebas no lo vieron | Casos agregados |
|---|---|---|---|
| 2026-12-29 | En Windows, `npm run cases` y `npm run judge` terminaban con error y sin decir por qué | El CI solo corre en Linux, donde `npx` sí se puede lanzar así; y el error de lanzar no se mostraba | Ninguno: es la herramienta, no la API. Se comprobó a mano en Windows |
