# 03. Registrar un retiro

Operación: `forfeit_match`

## Lograr

La mesa registra que un atleta se retiró o fue descalificado, y el otro gana y avanza.

`win_method` es el primer campo con lista cerrada y el primero opcional: `src/validation.ts` todavía no sabe de eso.

## Leer

- Leer: `rules/match.md`
- Leer: `rules/validation.md`
- Leer: `rules/match_view.md`
- Leer: `src/validation.ts`
- Leer: `src/access.ts`
- Leer: `src/match_progress.ts`
- Leer: `src/match_view.ts`
- Leer: `src/operations/create_round_score.ts`

Y `npm run contract -- forfeit_match`.

## Listo cuando

- `npm run cases -- forfeit_match` pasa.
- `npm run judge -- forfeit_match create_round_score` pasa: las dos juntas, sobre los mismos torneos.

## Necesita

La tarea 02.
