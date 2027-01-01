import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import contract from "../contract/openapi.json";

const { ASSETS: publicFiles } = env as Env & { ASSETS: Fetcher };

const ask = (path: string) => publicFiles.fetch(`http://api${path}`, { redirect: "manual" });

const findLoaded = (page: string) => [...page.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="(https:[^"]+)"[^>]*>/g)].map(([tag, address]) => ({ tag, address }));

test.each([["/docs", 2], ["/redoc", 1]])("%s abre sin token y carga de jsDelivr solo versiones exactas, con su integrity", async (path, files) => {
  const response = await ask(path);
  expect([response.status, response.headers.get("Content-Type")]).toEqual([200, "text/html; charset=utf-8"]);
  const page = await response.text();
  expect(page).toContain("/openapi.json");
  const loaded = findLoaded(page);
  expect(loaded).toHaveLength(files);
  for (const { tag, address } of loaded) {
    expect(address).toMatch(/^https:\/\/cdn\.jsdelivr\.net\/npm\/[a-z-]+@\d+\.\d+\.\d+\//);
    expect(tag).toMatch(/ integrity="sha384-[\w+/]{64}"/);
    expect(tag).toContain(' crossorigin="anonymous"');
  }
});

test("/openapi.json da el contrato, con la misma versión que /health", async () => {
  const response = await ask("/openapi.json");
  expect([response.status, response.headers.get("Content-Type")]).toEqual([200, "application/json"]);
  const { version } = await (await exports.default.fetch(new Request("http://api/health"))).json<{ version: string }>();
  expect(await response.json()).toEqual({ ...contract, info: { ...contract.info, version } });
});

test("/ lleva a /docs", async () => {
  const response = await ask("/");
  expect([response.status, response.headers.get("Location")]).toEqual([307, "/docs"]);
});

test("el contrato no habla del servidor anterior", () => {
  expect(contract.info.description).not.toMatch(/30-50 segundos|0\.x|CHANGELOG/);
});
