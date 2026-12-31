# 121. Pedir el CI, o que se declare que no tiene

## Lograr

Pacha lo decidió el 2026-12-31: un atleta se guarda con su CI o con la declaración de que no tiene. Hoy el CI puede faltar y nadie se entera, y sin él la API solo avisa de un posible repetido.

**El campo nuevo,** `has_no_ci`, en `create_athlete`, `update_athlete`, `create_my_athlete` y `update_my_athlete`: opcional, sí o no; si falta o llega `null`, es no. Va después de `ci`.

**La regla.** «Vacío» es `null`, `""` o solo espacios:

| `ci` | `has_no_ci` | Al crear | Al editar |
|---|---|---|---|
| con un CI | no | se guarda | se guarda |
| con un CI | sí | 422 `Si no tiene CI, deja el CI vacío` | igual |
| vacío | sí | se guarda `null` | se borra |
| vacío | no | 422 `Escribe el CI o marca que no tiene` | igual |
| no llega | sí | se guarda `null` | se borra |
| no llega | no | 422 `Escribe el CI o marca que no tiene` | el CI no cambia ni se mira |

Los dos 422 son `value_error` en `["body", "ci"]`, con `ctx` `{"error": {}}` e `input` tal como llegó `ci`, o `null` si no llegó. Salen junto con los de los demás campos, en el lugar de `ci`. Si `ci` o `has_no_ci` ya están mal por su cuenta, sale solo ese error.

**No se guarda nada nuevo.** Con la regla puesta, `ci` en `null` ya quiere decir «declaró que no tiene»: `src/schema.sql` y las respuestas no cambian. Los atletas guardados antes sin CI no se tocan: son de prueba (Pacha, 2026-12-31).

## A quién rompe

- **La página de Kike**, al crear o editar un atleta sin CI: su formulario manda `ci: null` (`athlete-form.ts` de su repo, visto el 2026-12-31) y va a recibir el 422. Necesita el check «No tiene CI», que manda `has_no_ci: true`, y al editar a uno sin CI el check aparece marcado. Con CI, todo sigue igual.
- **La tarea 108:** espera a esta, y crea sus atletas de prueba sin CI con `has_no_ci: true`.

## El juez va a fallar, y es a propósito

Las partidas graban que la API anterior acepta guardar sin CI. Contado el 2026-12-31 en las 1.600:

| Operación | Aceptadas | Sin CI | Partidas con alguna |
|---|---:|---:|---:|
| `create_athlete` | 286 | 225 | 59 |
| `create_my_athlete` | 270 | 131 | 57 |
| `update_athlete`, borrando el CI | 788 | 47 | 32 |
| `update_my_athlete`, borrando el CI | 462 | 16 | 14 |

No saltes esas partidas ni le enseñes al juez a perdonarlas. Haz el mismo cambio en `dev` de la API anterior, en su propio PR, y que su simulador mande a veces `has_no_ci`. Vuelve a grabar con ella las clases que lo tocan y reemplaza solo esos archivos. Tiene que seguir habiendo atletas guardados sin CI y también intentos rechazados: compruébalo contando otra vez. Se graba una sola vez para esta y la 109.

## Leer

- Leer: `rules/athletes.md`
- Leer: `src/athletes.ts`
- Leer: `src/athlete_update.ts`
- Leer: `src/validation.ts`

De `rules/athlete_update.md` y `rules/my_athletes.md`, solo lo que habla del CI.

## Listo cuando

- Cada fila de la regla tiene su caso, primero en rojo, al crear y al editar, y las dos operaciones de familias rechazan guardar sin CI y sin declararlo. También: `has_no_ci` que no es sí o no; `ci` mal escrito con `has_no_ci` en sí; el 422 junto con otro campo malo; y editar otro dato de un atleta guardado sin CI, que se acepta.
- Los casos que hoy guardan sin CI o lo borran dicen lo nuevo, como `newathlete-02`, `newathlete-05`, `newathlete-24`, `editathlete-02`, `editathlete-03`, `mynewathlete-02`, `mynewathlete-14` y `myeditathlete-03`. Los que no tratan del CI, solo mandan `has_no_ci`.
- `contract/openapi.json` tiene `has_no_ci` en lo que reciben las cuatro, y su texto explica la regla.
- `CONTRACT.md` lo dice en «Lo que va a notar quien usa la API».
- `DECISIONS.md` ya no dice que el CI es opcional: dice que se escribe o se declara que no tiene, porque hay niños sin CI.
- `npm run judge -- --all` pasa entero, con las partidas nuevas.

## Necesita

- El repo `taekwondo-tournament-manager`, para cambiar `dev` y volver a grabar. Toca `rules/`, `cases/`, `judge/` y `contract/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
- Se hace junto con la 109, en la misma sesión: las dos cambian qué acepta un atleta y vuelven a grabar `people` y `account`. Primero la 109.
- No espera a Kike: recibe esta API cuando estén hechas estas tareas, así que la conoce ya con la regla. Al entregarla, avísale del check.
