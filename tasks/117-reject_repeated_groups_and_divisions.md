# 117. Rechazar grupos y divisiones con casi el mismo nombre

## Lograr

Cierra gap-o. Pacha lo decidió el 2026-12-31.

Hoy `update_category_structure` solo rechaza el nombre idéntico: se puede guardar un grupo «Novatos» y otro «novatos», y quedan categorías que se leen igual pero son de otros grados.

**La regla nueva:** dentro de `grade_groups`, y dentro de `age_divisions`, no puede haber dos nombres que solo cambian en mayúsculas, tildes o espacios de más. Son las comprobaciones 3 y 12, en el mismo orden y con el mismo 422. Se compara igual que los clubes de la tarea 109.

**El texto** nombra cada forma en que se escribió, recortada, una vez cada una y en el orden de siempre: `Hay grupos de grado con el mismo nombre: Novatos, novatos`. Con dos idénticos sigue como hoy: `Hay grupos de grado con el mismo nombre: Novatos`.

**No cambia:**

- Un grupo y una división pueden llamarse igual.
- La comprobación de Festival, que es la 13.
- Lo que ya está guardado. Si una estructura ya tiene dos casi iguales, hay que corregir uno la próxima vez que se guarde.

## El juez

Las partidas graban que se aceptan: 4 pasos en 2 partidas, `structure-000006` y `structure-000042`, contado el 2026-12-31. En ellas hay también dos intentos que fallan por otra cosa. Haz el mismo cambio en `dev` de la API anterior y vuelve a grabar la clase `structure`. No saltes partidas. Las nuevas tienen que seguir teniendo el caso, ahora rechazado: compruébalo contando otra vez.

## Leer

- Leer: `rules/structure_update.md`
- Leer: `src/operations/update_category_structure.ts`
- Leer: `src/athletes.ts`

## Listo cuando

- `replace-24`, que hoy da 200, da la 3, primero en rojo. Hay casos para una tilde, para espacios de más en medio, para dos divisiones, para un grupo y una división que se llaman igual, y con `validate_only=true`.
- La regla está en `rules/structure_update.md`, y gap-o ya no está en `rules/gaps.md`.
- `npm run judge -- update_category_structure --all` pasa con las partidas nuevas.

## Necesita

- La 109, que deja en un lugar común la comparación de nombres.
- El repo `taekwondo-tournament-manager`. Toca `rules/`, `cases/` y `judge/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
