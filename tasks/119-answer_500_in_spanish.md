# 119. El error inesperado, en español y dentro de `detail`

## Lograr

Cierra gap-k. Pacha lo decidió el 2026-12-31.

Cuando falla algo que nadie previó, la API responde 500 con el texto suelto `Internal Server Error`. Todos los demás errores llegan en JSON, en español y dentro de `detail`, que es donde la página busca el mensaje.

**La regla nueva:** responde 500 con este JSON, siempre el mismo:

```json
{ "detail": "Algo falló en el servidor. Revisa si el cambio se guardó antes de intentar de nuevo." }
```

Dice que se revise porque el fallo puede ocurrir después de guardar.

**No cambia:**

- El estado 500, el registro del error y la alerta.
- **Privacidad:** la respuesta no lleva el mensaje del error, su tipo ni la operación.
- Los errores que da Cloudflare antes de llegar a este código, como el de haber gastado el cupo del día.

Es un texto publicado que cambia, con el sí de Pacha. Va en `CONTRACT.md`, con lo que quien usa la API va a notar.

## El juez

Ninguna de las 1.600 partidas tiene un 500, contado el 2026-12-31. No hay que volver a grabar ni cambiar la API anterior; los casos van con ★.

## Leer

- Leer: `rules/alerts.md`
- Leer: `src/api.ts`
- Leer: `cases/alerts.ts`

## Listo cuando

- `alert-09` a `alert-13` y `alert-15` a `alert-18` esperan el JSON nuevo, primero en rojo, y comprueban que es JSON por su `Content-Type`.
- La regla está en `rules/alerts.md`, y gap-k ya no está en `rules/gaps.md`.

## Necesita

Nada. Toca `rules/` y `cases/`: lleva la etiqueta `cambia-reglas`, con la decisión de Pacha de arriba como su sí.
