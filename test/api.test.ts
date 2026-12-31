import { exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import routes from "../contract/routes.json";

const get = (path: string) => exports.default.fetch(new Request(`http://api${path}`));

test("health responde ok con la base creada", async () => {
  const response = await get("/health");
  expect([response.status, await response.json()]).toEqual([200, { status: "ok", version: "local" }]);
});

test("una ruta que no existe responde 404 en español", async () => {
  const response = await get("/api/v1/nada");
  expect([response.status, await response.json()]).toEqual([404, { detail: "No existe esa ruta" }]);
});

test.each([...new Set(routes.map(({ path }) => path))])("%s dice qué métodos acepta", async (path) => {
  const accepted = routes.filter((route) => route.path === path).map(({ method }) => method).sort().join(", ");
  const response = await exports.default.fetch(new Request(`http://api${path.replace(/\{\w+\}/g, "1")}`, { method: "OPTIONS" }));
  expect([response.status, response.headers.get("Allow"), await response.json()]).toEqual([405, accepted, { detail: `Esta ruta no acepta OPTIONS; acepta ${accepted}` }]);
});

test.each([...new Set(routes.map(({ path }) => path))])("%s no acepta HEAD", async (path) => {
  const accepted = routes.filter((route) => route.path === path).map(({ method }) => method).sort().join(", ");
  const response = await exports.default.fetch(new Request(`http://api${path.replace(/\{\w+\}/g, "1")}`, { method: "HEAD" }));
  expect([response.status, response.headers.get("Allow"), await response.text()]).toEqual([405, accepted, ""]);
});

test.each([...new Set(routes.map(({ path }) => path))])("%s con una barra de más al final manda a la dirección sin la barra", async (path) => {
  const address = `http://api${path.replace(/\{\w+\}/g, "1")}`;
  const response = await exports.default.fetch(new Request(`${address}/?a=1`, { redirect: "manual" }));
  expect([response.status, response.headers.get("Location"), await response.text()]).toEqual([307, `${address}?a=1`, ""]);
});

test("una letra codificada en la dirección no impide quitarle la barra del final", async () => {
  const response = await exports.default.fetch(new Request("http://api/api/v1/%63lubs/", { redirect: "manual" }));
  expect([response.status, response.headers.get("Location")]).toEqual([307, "http://api/api/v1/%63lubs"]);
});

test.each(["/", "//", "/api/v1/", "//clubs/", "/api/v1//clubs/", "/api/v1/clubs//1/"])("%s no es una ruta aunque se le quite la barra del final", async (path) => {
  const response = await exports.default.fetch(new Request(`http://api${path}`, { redirect: "manual" }));
  expect([response.status, await response.json()]).toEqual([404, { detail: "No existe esa ruta" }]);
});
