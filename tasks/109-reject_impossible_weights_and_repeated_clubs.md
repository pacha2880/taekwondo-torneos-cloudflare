# 109. Rechazar pesos imposibles y clubes repetidos

## Lograr

Pacha lo decidió el 2026-12-30. Cierra gap-f, gap-x y la parte del peso de gap-q; la fecha de nacimiento de gap-q sigue abierta.

**Pesos.** El declarado del atleta y el de la balanza valen si son mayores que 0 y no pasan de 300 kg, con 300 incluido. Si no, es el 422 de siempre: `greater_than`, `Tiene que ser mayor que 0`, o `less_than_equal`, `Tiene que ser 300 o menos`. Hoy el declarado acepta 0, negativos y 400, y la balanza acepta 400. Vale en las cinco operaciones que reciben un peso: `create_athlete`, `update_athlete`, `create_my_athlete`, `update_my_athlete` y `record_weigh_in`.

**Clubes.** No puede haber dos cuyo nombre solo cambia en mayúsculas, tildes o espacios de más: `Tigres`, `tigres` y `TÍGRES` son el mismo. Responde el 409 que ya existe, `Ya existe un club con ese nombre`, al crear y al editar. Un club puede cambiar las mayúsculas o las tildes de su propio nombre. Se compara igual que los atletas parecidos: `comparableName`, que hoy está dentro de `src/athletes.ts`, pasa a un lugar común.

**No cambia:** lo que ya está guardado, ni los límites de las categorías de la estructura.

## El juez va a fallar, y es a propósito

Las partidas graban que la API anterior acepta esto. Contado el 2026-12-30 en las 1.600:

| Qué aceptó | Pasos | Partidas |
|---|---:|---|
| Un club repetido | 13 | 13 |
| Un peso declarado de 0 o menos | 3 | 3 |
| Más de 300 kg, declarado o en la balanza | 0 | 0 |

No saltes esas partidas ni le enseñes al juez a perdonarlas. Haz el mismo cambio en `dev` de la API anterior, en su propio PR, y vuelve a grabar con ella las clases que lo tocan (`people` y `account`; si el juez marca otra, también). Reemplaza solo esos archivos. Las grabaciones tienen que seguir teniendo intentos de club repetido y de peso 0, ahora rechazados: compruébalo contando otra vez.

## Leer

- Leer: `rules/clubs.md`
- Leer: `src/weight.ts`
- Leer: `src/clubs.ts`
- Leer: `src/athletes.ts`

De `rules/weigh_in.md`, `rules/athletes.md`, `rules/athlete_update.md` y `rules/my_athletes.md`, solo lo que habla del peso.

## Listo cuando

- Cada límite tiene su fila y su caso, primero en rojo: 0; 0,1; 300; 300,1; y un número que además tiene dos decimales. Los clubes, por mayúscula, por tilde, por espacios en medio, al editar con el nombre de otro y al editar el propio.
- `newclub-05` y `editclub-06`, que hoy dicen lo contrario, dicen 409. `weigh-42` y `weigh-43`, el peso `"nan"` e `"inf"`, dicen lo que responda la API anterior con el límite puesto.
- `rules/gaps.md` ya no tiene gap-f ni gap-x, y gap-q habla solo de la fecha.
- El contrato muestra los límites del peso.
- `npm run judge -- --all` pasa entero, con las partidas nuevas.

## Necesita

- Se hace junto con la 121, en la misma sesión: los dos cambios en la API anterior y una sola grabación.
- El repo `taekwondo-tournament-manager`, para cambiar `dev` y volver a grabar. Toca `rules/`, `cases/`, `judge/` y `contract/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
