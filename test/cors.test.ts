import { runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import { createApi } from "../src/api";

const PUBLISHED_FRONTEND = "https://taekwondo-tournament-web.vercel.app";
const FRONTEND = "https://frontend.example";
const OTHER = `${FRONTEND}.ajena.example`;
const ASKED_BEFORE = { "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type" };

const ask = (origins: string, path: string, headers: Record<string, string>, method = "GET") =>
  runInDurableObject(env.DATABASE.getByName("main"), async (_, { storage }) =>
    createApi(storage, { ...env, CORS_ORIGINS: origins as Env["CORS_ORIGINS"] }).fetch(new Request(`http://api${path}`, { method, headers })),
  );

const allowed = ({ headers }: Response) => headers.get("Access-Control-Allow-Origin");

test.each([[PUBLISHED_FRONTEND, PUBLISHED_FRONTEND], [OTHER, null], ["http://localhost:3000", null]])("lo publicado, desde %s, autoriza a %s", async (origin, expected) => {
  const response = await exports.default.fetch(new Request("http://api/health", { headers: { Origin: origin } }));
  expect([response.status, allowed(response), response.headers.get("Vary")]).toEqual([200, expected, "Origin"]);
});

test("con * cualquier dirección está autorizada", async () => {
  const response = await ask("*", "/health", { Origin: OTHER });
  expect([allowed(response), response.headers.get("Vary")]).toEqual(["*", "Origin"]);
});

test.each([FRONTEND, `${FRONTEND}/`, ` http://localhost:5173 , ${FRONTEND} ,`])("la lista «%s» autoriza al frontend y a nadie más", async (origins) => {
  const response = await ask(origins, "/api/v1/clubs", { Origin: FRONTEND });
  expect([response.status, allowed(response), response.headers.get("Access-Control-Expose-Headers"), response.headers.get("Vary")]).toEqual([200, FRONTEND, "ETag", "Origin"]);
  const refused = await ask(origins, "/api/v1/clubs", { Origin: OTHER });
  expect([refused.status, allowed(refused), refused.headers.get("Vary")]).toEqual([200, null, "Origin"]);
});

test.each(["", " , "])("con la variable en «%s» no se autoriza a ninguna", async (origins) => {
  expect(allowed(await ask(origins, "/health", { Origin: FRONTEND }))).toBeNull();
  expect((await ask(origins, "/api/v1/clubs", { Origin: FRONTEND, ...ASKED_BEFORE }, "OPTIONS")).status).toBe(405);
});

test.each([["/api/v1/nada", 404], ["/api/v1/athletes", 401], ["/api/v1/clubs/x", 422], ["/api/v1/tournaments/1/start", 405]] as const)("un error en %s también la lleva", async (path, status) => {
  const response = await ask(FRONTEND, path, { Origin: FRONTEND });
  expect([response.status, allowed(response)]).toEqual([status, FRONTEND]);
});

test("el pedido previo de una autorizada responde qué se puede mandar", async () => {
  const response = await ask(FRONTEND, "/api/v1/clubs", { Origin: FRONTEND, ...ASKED_BEFORE }, "OPTIONS");
  expect([response.status, allowed(response), response.headers.get("Access-Control-Allow-Methods"), response.headers.get("Access-Control-Allow-Headers"), response.headers.get("Access-Control-Max-Age"), response.headers.get("Access-Control-Allow-Credentials")]).toEqual([
    204, FRONTEND, "GET, POST, PUT, PATCH, DELETE, OPTIONS", "Authorization, Content-Type, If-None-Match", "600", null,
  ]);
});

test("el pedido previo de otra dirección sigue en 405", async () => {
  const response = await ask(FRONTEND, "/api/v1/clubs", { Origin: OTHER, ...ASKED_BEFORE }, "OPTIONS");
  expect([response.status, allowed(response), response.headers.get("Access-Control-Allow-Methods")]).toEqual([405, null, null]);
});

test("sin Origin no cambia nada", async () => {
  expect(allowed(await ask("*", "/health", {}))).toBeNull();
  expect((await ask("*", "/api/v1/clubs", ASKED_BEFORE, "OPTIONS")).status).toBe(405);
});
