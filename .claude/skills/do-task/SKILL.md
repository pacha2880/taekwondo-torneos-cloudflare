---
name: do-task
description: Hace una tarea de tasks/ o arregla un bug, de principio a fin y hasta que se publica. Usar con «haz la siguiente tarea», «haz la tarea N», «arregla este bug» o «sigue con el proyecto».
---

# Hacer una tarea

1. `npm ci`. La siguiente tarea es el primer archivo de `tasks/`, sin contar `tasks/done/`. Si en «Necesita» pide algo que no está, dilo y para.
2. Trabaja en una rama nueva desde `origin/main`. Lee lo que la tarea manda leer. Para entender un caso, míralo en `cases/`. El resto del repo no hace falta.
3. **Rojo.** Corre `npm run cases -- <operación>` y mira fallar cada caso. Si uno pasa sin código, para: ese caso no prueba nada.
4. **Verde.** Agrega la operación a `src/operations/index.ts` y escribe el código hasta que pasen todos. Para repetir uno solo: `npm run cases -- bracket-03`.
5. Corre `npm run judge -- <operación>`. Compara con torneos completos y encuentra lo que los casos no dicen.
6. `git add -A`, para que se vean los archivos nuevos. Pasa el agente `revisor` y arregla lo que marque como «Bloquea» o «Importante».
7. Mueve la tarea a `tasks/done/` y corre `npm run check` entero.
8. Haz un commit con prefijo (`feat:`, `fix:`, `docs:`, `chore:`) y abre el PR. En la descripción pon qué quedó hecho y el resumen de pasos del juez.
9. El CI prueba, une y publica solo. Quédate hasta verlo en verde; si falla, arréglalo.

## Cuándo parar

Deja el PR en borrador, con lo que probaste y la diferencia exacta, si pasa algo de esto:

- La misma diferencia sigue después de tres intentos.
- Una regla, un caso y el juez no dicen lo mismo.
- El juez falla en algo que ninguna regla dice. Escribe la fila que falta como propuesta, en la descripción.
- Para seguir habría que tocar `rules/`, `cases/`, `judge/`, `contract/` o `src/schema.sql`.

# Arreglar un bug

1. Reproduce el error. Si no puedes, para y pregunta qué faltó.
2. **Primer commit, solo la prueba.** Agrega la fila en `rules/`, su caso en `cases/` y los casos vecinos: el valor justo antes y justo después, el otro lado, el que está vacío. Corre `npm run cases` y mira fallar el del bug.
3. **Segundo commit, el arreglo.** Solo `src/`. Si la misma causa puede estar en otra operación, revísala también.
4. Agrega la fila en `BUGS.md`. La columna que importa es por qué las pruebas no lo vieron.
5. `npm run check`, `revisor` y PR. El CI lo va a rechazar porque toca `cases/`: es lo esperado. Pacha mira el caso nuevo y pone la etiqueta `cambia-reglas`; nunca la pongas tú.
