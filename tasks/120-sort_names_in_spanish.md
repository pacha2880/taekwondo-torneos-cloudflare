# 120. Ordenar los nombres como en español

## Lograr

Cierra gap-d. Pacha lo decidió el 2026-12-31.

Hoy los nombres se ordenan por el código de cada letra: Zoe, ana, Álvaro. En una lista larga parece que Álvaro no está.

**La regla nueva:** Álvaro, ana, Zoe. Al ordenar no cuentan las mayúsculas ni las tildes, y la ñ va después de la n y antes de la o. Lo demás, como espacios y guiones, sigue por su código. Si dos quedan iguales, va antes el de `id` menor.

Vale en las listas donde se busca a alguien:

- `list_athletes`, `list_my_athletes` y `list_eligible_athletes`
- `list_category_registrants`
- `list_clubs`

**No cambia:**

- El sorteo de las llaves.
- Los rankings, tampoco sus desempates por nombre: `get_tournament_ranking` y `get_poomsae_ranking`.
- Los demás lugares que ordenan texto: `list_accounts`, los que faltan pesar de `start_tournament`, los errores de la estructura y los correos de cierre.

Cuidado con la ñ: quitar las tildes separando los signos la vuelve una n. La regla se escribe letra por letra, y no con el orden de idioma de cada lenguaje, para que las dos API den lo mismo.

## El juez

Contado el 2026-12-31: cambia el orden de 749 de las 1.105 listas grabadas de estas operaciones, en las clases `people`, `account` y `structure`. Haz el mismo cambio en `dev` de la API anterior y vuelve a grabar esas clases. No saltes partidas ni le enseñes al juez a ignorar el orden.

La 109 vuelve a grabar `people` y `account`, y la 117, `structure`. Conviene hacer los tres cambios en la API anterior y grabar una sola vez.

## Leer

- Leer: `src/text_order.ts`
- Leer: `src/athletes.ts`
- Leer: `src/operations/list_clubs.ts`
- Leer: `src/operations/list_category_registrants.ts`
- Leer: `src/operations/list_eligible_athletes.ts`

De `rules/data.md`, la parte «Orden de los textos».

## Listo cuando

- Cada una de las cinco listas tiene un caso, primero en rojo, con mayúscula, minúscula y tilde. Hay casos para la ñ, para dos nombres iguales salvo una tilde, y para un nombre que es el comienzo de otro.
- `rules/data.md` dice qué lista usa cada orden, y gap-d ya no está en `rules/gaps.md`.
- Se midió `list_athletes` con 1.000 atletas inventados, antes y después: entra en el tiempo de CPU del plan gratis.
- El juez pasa entero con las partidas nuevas.

## Necesita

- El repo `taekwondo-tournament-manager`. Toca `rules/`, `cases/` y `judge/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
