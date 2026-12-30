# 56. Reordenar la cola

Operación: `reorder_area_queue`

## Lograr

El administrador manda los combates pendientes del área en el orden nuevo.

- Los que no son pendientes conservan su número.
- Que una lista no repita elementos ya se comprueba para los roles, en `src/team.ts`, con otro texto: compártelo.
- Se admiten mil combates: no los pongas como parámetros sueltos de una consulta, que en Cloudflare admite cien. `json_each` recibe la lista en uno solo.

## Leer

- Leer: `rules/queues.md`
- Leer: `src/areas.ts`
- Leer: `src/area_queues.ts`
- Leer: `src/queue_view.ts`
- Leer: `src/validation.ts`
- Leer: `src/team.ts`

Y `npm run contract -- reorder_area_queue`.

## Listo cuando

- `npm run cases -- reorder_area_queue get_area_queue` pasa.
- `npm run judge -- reorder_area_queue get_area_queue` pasa.

## Necesita

La tarea 55.
