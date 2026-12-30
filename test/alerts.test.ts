import { env } from "cloudflare:workers";
import { afterEach, expect, test, vi } from "vitest";
import { sendAlert } from "../src/alerts";
import { createApi } from "../src/api";

const service = { address: "https://alertas.example/alert", key: "clave-inventada" };
const neverAnswers = (_: unknown, init?: RequestInit) =>
  new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal?.reason)));

afterEach(() => vi.restoreAllMocks());

test("un servicio que no contesta se abandona a los 10 segundos", async () => {
  const deadline = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(deadline.signal);
  vi.spyOn(globalThis, "fetch").mockImplementation(neverAnswers);
  const sending = sendAlert(service, { nivel: "info", titulo: "Alerta de prueba" });
  expect(timeout.mock.calls).toEqual([[10_000]]);
  expect(await Promise.race([sending, new Promise((resolve) => setTimeout(resolve, 20, "sigue esperando"))])).toBe("sigue esperando");
  deadline.abort(new DOMException("tardó", "TimeoutError"));
  expect(await sending).toEqual({ failure: "No se pudo contactar al servicio de alertas" });
});

test("un HEAD no llega a la operación: con la base rota responde 405 y no avisa", async () => {
  const pending: Promise<void>[] = [];
  const readDatabase = vi.fn(() => { throw new Error("falla inventada"); });
  const brokenStorage = { sql: { exec: readDatabase } } as unknown as DurableObjectStorage;
  const api = createApi(brokenStorage, { ...env, ALERTS_URL: service.address, ALERTS_KEY: service.key }, (work) => pending.push(work));
  expect((await api.request("/api/v1/clubs", { method: "HEAD" })).status).toBe(405);
  expect([readDatabase.mock.calls, pending]).toEqual([[], []]);
});
