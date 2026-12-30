# 89. Ver los correos de cierre

Operación: `list_outbox`

## Lograr

Un administrador ve qué correos de cierre hay y cómo le fue a cada uno.

- Crear: `src/outbox.ts`, con la bandeja de un torneo tal como sale en la respuesta. La usa también la tarea 90.

## Leer

- Leer: `rules/outbox.md`, hasta «Ver la bandeja»
- Leer: `src/stored_values.ts`
- Leer: `src/operations/list_match_corrections.ts`

Y `npm run contract -- list_outbox`.

## Listo cuando

- `npm run cases -- list_outbox` pasa.
- `npm run judge -- list_outbox` pasa.

## Necesita

Nada.
