# 116. Rechazar un área con casi el mismo nombre que otra

## Lograr

Cierra gap-z. Pacha lo decidió el 2026-12-31.

Hoy solo se rechaza el nombre idéntico: con «Área 1» en el torneo se puede crear «área 1», y un atleta puede ir a la equivocada.

**La regla nueva:** en un torneo no puede haber dos áreas cuyo nombre solo cambia en mayúsculas, tildes o espacios de más. Responde el 409 que ya existe, `Ya hay un área con ese nombre en el torneo`, en `create_area` y en `update_area`. Se compara igual que los clubes de la tarea 109.

**No cambia:**

- Un área puede corregir su propio nombre, de «area 1» a «Área 1».
- Dos torneos pueden tener cada uno su «Área 1» (`newarea-06`).
- Lo que ya está guardado. Si un torneo ya tiene dos casi iguales, enviar el nombre que el área ya tenía, letra por letra, sigue dando 200: así se le puede cambiar el color.

## El juez

Las partidas graban que se aceptan: 38 pasos en 35 partidas, de las clases `area`, `exhibition` y `live`, contado el 2026-12-31. Haz el mismo cambio en `dev` de la API anterior y vuelve a grabar esas clases. No saltes partidas. Las nuevas tienen que seguir teniendo intentos de nombre repetido, ahora rechazados: compruébalo contando otra vez.

La tarea 115 vuelve a grabar las mismas tres clases. Conviene hacer los dos cambios en la API anterior y grabar una sola vez.

## Leer

- Leer: `src/areas.ts`
- Leer: `src/athletes.ts`
- Leer: `src/operations/update_area.ts`

De `rules/areas.md`, las partes «Crear un área» y «Editar un área».

## Listo cuando

- `newarea-05` y `editarea-10`, que hoy dicen lo contrario, dicen 409, primero en rojo. Hay casos, al crear y al editar, para una tilde y para espacios de más en medio; y al editar, para corregir el propio nombre y para enviar el mismo cuando ya hay otra casi igual.
- La regla está en `rules/areas.md`, y gap-z ya no está en `rules/gaps.md`.
- El juez pasa entero con las partidas nuevas.

## Necesita

- La 109, que deja en un lugar común la comparación de nombres.
- El repo `taekwondo-tournament-manager`. Toca `rules/`, `cases/` y `judge/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
