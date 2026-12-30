# 34. Editar un club

Operación: `update_club`

## Lograr

El administrador le cambia el nombre a un club. Mandar el mismo que ya tenía no es un repetido.

El ranking guardado se borra solo cuando cambia el nombre de un club: ya lo hace un disparador de la base.

## Leer

- Leer: `rules/clubs.md`
- Leer: `rules/validation.md`
- Leer: `src/validation.ts`
- Leer: `src/clubs.ts`
- Leer: `src/operations/create_club.ts`
- Leer: `src/operations/update_team_user.ts`

Y `npm run contract -- update_club`.

## Listo cuando

- `npm run cases -- update_club get_tournament_ranking` pasa: un caso usa las dos.
- `npm run judge -- update_club create_club list_clubs get_club` pasa.

## Necesita

Las tareas 31 y 33.
