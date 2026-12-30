# 105. Cerrar el contrato entero

## Lograr

Saber si toda la API nueva, junta, hace lo mismo que la anterior, y qué falta para cambiar una por otra. Con esta tarea no queda ningún grupo por preparar.

- Crear: `CONTRACT.md`. Cuántas partidas y pasos de cada operación se compararon y qué falló; el cupo de un día de torneo con todo; y la lista de lo que falta para reemplazar la API anterior.

La lista se arma mirando, no de memoria: los PR abiertos, los secretos que el CI avisa que faltan, los ★ de `rules/` que nota quien usa la API, y cómo se pasan los datos. Pasar los datos no es de esta tarea: solo dice qué hay que decidir.

## Leer

- Leer: `AGENTS.md`
- Leer: `GROUPS.md`

`PILOT.md` es el modelo de cómo queda, y `QUOTA.md` tiene los cupos.

## Listo cuando

- Todas las operaciones de `contract/routes.json` están en `src/operations/index.ts`.
- `npm run cases` y `npm run judge -- --all` pasan, sin nombrar operaciones: corren todas. El juez va en cuatro partes, como dice `MEMORY.md`.
- Cero diferencias. Si hay una, se arregla como bug, con su caso.

## Necesita

Las tareas 92 a 104.
