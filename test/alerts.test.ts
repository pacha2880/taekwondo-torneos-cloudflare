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

test("un HEAD que falla avisa con el nombre de la operación", async () => {
  const sent: string[] = [];
  const pending: Promise<void>[] = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(globalThis, "fetch").mockImplementation(async (_, init) => {
    sent.push(String(init?.body));
    return new Response(null, { status: 204 });
  });
  const brokenStorage = { sql: { exec: () => { throw new Error("falla inventada"); } } } as unknown as DurableObjectStorage;
  const api = createApi(brokenStorage, { ...env, ALERTS_URL: service.address, ALERTS_KEY: service.key }, (work) => pending.push(work));
  expect((await api.request("/api/v1/clubs", { method: "HEAD" })).status).toBe(500);
  await Promise.all(pending);
  expect(sent.map((text) => JSON.parse(text).detalle)).toEqual(["list_clubs"]);
});
