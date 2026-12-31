# 126. El peso del atleta es solo una referencia: en el torneo decide la balanza

## Lograr

Pacha lo decidió el 2026-12-31. Hoy el peso del atleta decide en qué categoría puede estar, y cambiarlo lo mueve o lo retira de sus torneos abiertos, o da un 409 si uno está en curso. Desde ahora:

1. **Al inscribir, la categoría de peso es libre.** Encajar es género, edad y grado; el peso ya no se mira. Vale en `create_registration`, `create_my_registration`, `update_registration_category`, `list_eligible_athletes`, `list_eligible_categories` y `list_my_athlete_eligible_categories`. Los dos textos de «El peso del atleta es…» desaparecen.
2. **Cambiar el peso del atleta no toca ninguna inscripción,** en ningún estado del torneo, y no pide confirmar. Vale en `update_athlete` y `update_my_athlete`.
3. **En el pesaje no se inscribe ni se cambia de categoría.** `create_registration` y `update_registration_category` piden `REGISTRATION_OPEN`; si no, el 409 de siempre, `Las inscripciones no están abiertas`. Cuenta el estado de ahora (`currentStatus`): en el instante de la fecha límite ya no se puede.

La balanza sigue igual: `record_weigh_in` compara con los límites de la categoría inscrita.

**No cambia:**

- Una sola inscripción de combate y una de poomsae por torneo.
- En el pesaje, un administrador puede retirar a alguien (`delete_registration`). Ya no se lo puede volver a inscribir.
- Un administrador puede corregir el género, el grado o la fecha de nacimiento, también en el pesaje. Si por eso ya no encaja, pasa de categoría o se retira con `confirm_withdrawal`, como hoy.

**A qué categoría pasa en ese caso.** Hoy encajaba en una sola por modalidad; sin mirar el peso puede haber varias. Pasa a la que tiene los mismos `min_weight` y `max_weight` que la que deja, porque ese peso lo eligió quien lo inscribió. Si no hay ninguna, a la que corresponde al peso del atleta. Si tampoco hay, se lo retira.

**Cierra dos vacíos.** Un descalificado por peso ya no vuelve a pesarse porque le cambien el peso, lo reinscriban o lo pasen a otra categoría: gap-r y gap-v. Si le corrigen el género, el grado o la fecha y cambia de categoría, queda `PENDING`, como hoy (`refit-24`).

## Quien usa la API

La forma de los datos no cambia, pero las listas de categorías posibles traen todas las de peso, y no una sola de combate. Va en `CONTRACT.md`, en «Lo que va a notar quien usa la API», junto con las reglas 2 y 3. Las categorías traen `min_weight` y `max_weight`, y el atleta, `weight_kg`: con eso la página puede sugerir una. Los avisos y las confirmaciones son de la página, no de esta tarea.

## El juez

Contado el 2026-12-31 en las 1.600 partidas, lo que con la regla nueva da otra respuesta:

| Qué | Pasos |
|---|---:|
| Un cambio solo de peso que pide confirmar, mueve, retira o da 409 | 207 |
| Un cambio de categoría aceptado con la fecha límite vencida | 154 |
| Un rechazo por el peso al inscribir o cambiar de categoría | 82 |
| Una inscripción aceptada con la fecha límite vencida | 54 |

Cambian además casi todas las listas de quién encaja y dónde, y los 111 cambios de peso junto con otro dato. Son de las clases `people`, `account`, `registration` y `structure`. Haz el mismo cambio en `dev` de la API anterior y vuelve a grabarlas; si el juez marca otra, también. No saltes partidas. Las nuevas tienen que seguir teniendo inscripciones y cambios de categoría aceptados con las inscripciones abiertas, y rechazados en el pesaje: compruébalo contando otra vez.

## Leer

- Leer: `rules/registrations.md`
- Leer: `rules/athlete_update.md`
- Leer: `src/eligibility.ts`
- Leer: `src/registration_refit.ts`
- Leer: `src/enrollment.ts`

De `rules/categories.md`, «Quién encaja»; de `rules/athletes.md` y `rules/my_athletes.md`, las partes «Dónde encaja»; y de `rules/my_athletes.md`, los casos con inscripciones. En `rules/my_registrations.md`, busca lo que diga del peso.

## Listo cuando

- Los casos que dicen lo contrario dicen lo nuevo, primero en rojo. Entre otros: `eligible-04`, `enroll-04`, `enroll-05`, `enroll-13`, `enroll-14`, `enroll-22`, `enroll-42`, `changecategory-02`, `changecategory-10`, `changecategory-18`, `changecategory-21`, `refit-01` a `refit-06` y `refit-12`. Los que usaban el peso para mover a alguien pasan a usar el grado o la fecha: no se pierde lo que probaban de `confirm_withdrawal`.
- Hay casos nuevos para: inscribirse en una categoría de más peso y en una de menos; cambiar el peso con el torneo abierto, en pesaje, con el pesaje ya cargado y en curso; corregir el grado y quedar en los mismos límites aunque el peso del atleta sea otro; corregir la fecha y que esos límites no existan en la otra división; y retirar en el pesaje y no poder inscribir de nuevo.
- gap-r y gap-v ya no están en `rules/gaps.md`.
- El juez pasa entero con las partidas nuevas.

## Necesita

- El repo `taekwondo-tournament-manager`. Toca `rules/`, `cases/` y `judge/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
- Las tareas 109, 112, 117 y 120 vuelven a grabar algunas de las mismas clases. Conviene hacer todos los cambios en la API anterior y grabar una sola vez.
