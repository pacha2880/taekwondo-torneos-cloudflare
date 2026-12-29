# 10. Medir los cupos gratis

## Lograr

Saber si un día de torneo entra en el plan gratis de Cloudflare, con números medidos y no calculados.

- Crear: `QUOTA.md`. Cada cupo del plan gratis, lo que usa un torneo de un día y el porcentaje.

Los cupos del plan se leen en ese momento de la documentación oficial, con su enlace: pedidos al Worker, pedidos y duración del Durable Object, filas leídas, filas escritas y espacio.

Las filas leídas y escritas de cada operación salen de `rowsRead` y `rowsWritten` de cada consulta, en una prueba con un torneo de 300 inscritos.

## Leer

- Leer: `AGENTS.md`
- Leer: `src/api.ts`

## Listo cuando

- `QUOTA.md` dice cuántos pedidos de cada operación supone un día de torneo y por qué.
- Ningún cupo pasa del 50 %. Si uno pasa, dice cuál operación lo gasta y cómo bajarlo.

## Necesita

La tarea 08.
