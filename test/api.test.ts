import { exports } from "cloudflare:workers";
import { expect, test } from "vitest";

const get = (path: string) => exports.default.fetch(new Request(`http://api${path}`));

test("health responde ok con la base creada", async () => {
  const response = await get("/health");
  expect([response.status, await response.json()]).toEqual([200, { status: "ok" }]);
});

test("una operación del contrato sin escribir responde 501", async () => {
  expect((await get("/api/v1/accounts")).status).toBe(501);
});

test("una ruta que no existe responde 404 en español", async () => {
  const response = await get("/api/v1/nada");
  expect([response.status, await response.json()]).toEqual([404, { detail: "No existe esa ruta" }]);
});
