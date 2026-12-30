# 81. Ver la bitácora de un puntaje

Operación: `list_poomsae_score_corrections`

## Lograr

Un administrador ve quién corrigió un puntaje, cuándo y cuál era antes.

- Las correcciones ya se muestran con el puntaje: usa lo mismo.
- No se mira el estado del torneo ni si es de poomsae (scorelog-05).

## Leer

- Leer: `rules/poomsae.md`
- Leer: `src/poomsae.ts`
- Leer: `src/registrations.ts`
- Leer: `src/operations/list_match_corrections.ts`

Y `npm run contract -- list_poomsae_score_corrections`.

## Listo cuando

- `npm run cases -- list_poomsae_score_corrections create_poomsae_score_correction` pasa.
- `npm run judge -- list_poomsae_score_corrections` pasa.

## Necesita

La tarea 80.
