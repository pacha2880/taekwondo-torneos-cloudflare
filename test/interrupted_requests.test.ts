import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, expect, test, vi } from "vitest";
import { createApi } from "../src/api";

const JSON_TYPE = "application/json";
const FORM_TYPE = "application/x-www-form-urlencoded";
const MULTIPART_TYPE = "multipart/form-data; boundary=L";
const WITH_LENGTH = { "Content-Length": "500" };

afterEach(() => vi.restoreAllMocks());

function bodyThatIsCut(start: string) {
  let hasSentStart = false;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (hasSentStart) return controller.error(new Error("Network connection lost."));
      hasSentStart = true;
      controller.enqueue(new TextEncoder().encode(start));
    },
  });
}

test.each([
  ["un JSON", "/api/v1/clubs", JSON_TYPE, WITH_LENGTH],
  ["un JSON sin Content-Length", "/api/v1/clubs", JSON_TYPE, {}],
  ["un formulario", "/api/v1/auth/login", FORM_TYPE, WITH_LENGTH],
  ["un formulario sin Content-Length", "/api/v1/auth/login", FORM_TYPE, {}],
  ["un multipart", "/api/v1/auth/login", MULTIPART_TYPE, WITH_LENGTH],
])("%s que se corta por la mitad no es un error del servidor", async (_, path, type, length) => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ ok: true }));
  const alerts: Promise<void>[] = [];
  const response = await runInDurableObject(env.DATABASE.getByName("main"), async (_, { storage }) => {
    const api = createApi(storage, { ...env, ALERTS_URL: "https://alertas.example/alert", ALERTS_KEY: "clave-inventada" }, (work) => alerts.push(work));
    return api.fetch(new Request(`http://api${path}`, { method: "POST", body: bodyThatIsCut('{"name":'), headers: { "Content-Type": type, ...length } }));
  });
  expect([response.status, await response.json(), alerts, logged.mock.calls]).toEqual([400, { detail: "El pedido no llegó entero" }, [], []]);
});
