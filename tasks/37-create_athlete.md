# 37. Crear un atleta

Operación: `create_athlete`

## Lograr

El administrador registra un atleta en un club, y la respuesta avisa si parece repetido.

`update_athlete` va a usar lo mismo: qué acepta cada campo, el CI repetido, los parecidos y la respuesta con sus tres listas. Déjalo en `src/athletes.ts`.

- El peso ya se comprueba en `src/operations/update_category_structure.ts`: pasa esa comprobación a un archivo compartido.
- Un CI con medio emoji no es un texto: se mira antes que el formato.
- Los parecidos se buscan por fecha de nacimiento en la base, y el nombre se compara después en JavaScript, con `src/text_search.ts`.

## Leer

- Leer: `rules/athletes.md`
- Leer: `src/validation.ts`
- Leer: `src/dates.ts`
- Leer: `src/athletes.ts`
- Leer: `src/clubs.ts`
- Leer: `src/text_search.ts`
- Leer: `src/operations/create_team_user.ts`

Y `npm run contract -- create_athlete`.

## Listo cuando

- `npm run cases -- create_athlete update_category_structure` pasa.
- `npm run judge -- create_athlete update_category_structure` pasa.

## Necesita

Las tareas 32 y 36.
