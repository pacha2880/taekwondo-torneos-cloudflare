import { inspect } from "node:util";
import { expect, vi } from "vitest";
import { google } from "../judge/google_keys";
import type { AlertService, ExpectedAlerts } from "./scene";

const ALERTS_URL = "https://alertas.example/alert";
const ALERTS_KEY = "clave-de-alertas-del-juez";
const SLOW_ANSWER_MILLISECONDS = 1000;
const TIME_FOR_ONE_ALERT_TOO_MANY_MILLISECONDS = 30;

type Variables = Partial<Record<"ALERTS_URL" | "ALERTS_KEY", string>>;
type Received = { address: string; method: string; authorization: string | null; type: string | null; text: string };

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function readable(value: unknown): string {
  if (value instanceof Error) return [value, value.stack, JSON.stringify(value), ...(value.cause === undefined ? [] : [readable(value.cause)])].join(" ");
  return typeof value === "string" ? value : inspect(value, { depth: null });
}

const answers: Record<AlertService, (request: Request) => Promise<Response>> = {
  accepts: async () => Response.json({ ok: true }),
  queues: async () => new Response(null, { status: 202 }),
  rejects: async () => Response.json({ ok: false }, { status: 401 }),
  redirects: async ({ redirect }) => (redirect === "manual" ? new Response(null, { status: 302, headers: { Location: "https://otra.example/" } }) : Response.json({ ok: true })),
  unreachable: () => Promise.reject(new TypeError("Network connection lost.")),
  slow: async () => {
    await wait(SLOW_ANSWER_MILLISECONDS);
    return Response.json({ ok: true });
  },
};

export function startAlertService(variables: Variables, { service = "accepts", without }: ExpectedAlerts) {
  const received: Received[] = [];
  const logged: string[] = [];
  let answered = 0;
  Object.assign(variables, { ALERTS_URL, ALERTS_KEY });
  if (without) delete variables[without];
  const note = (...values: unknown[]) => void logged.push(values.map(readable).join(" "));
  const spies = [
    ...(["error", "warn", "log", "info", "debug"] as const).map((method) => vi.spyOn(console, method).mockImplementation(note)),
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const keys = await google.answer(input, init);
      if (keys) return keys;
      const request = new Request(input, init);
      received.push({ address: request.url, method: request.method, authorization: request.headers.get("Authorization"), type: request.headers.get("Content-Type"), text: await request.text() });
      try {
        return await answers[service](request);
      } finally {
        answered += 1;
      }
    }),
  ];
  return {
    checkAnsweredFirst: (sent: string) => {
      if (service === "slow") expect(answered, `${sent}: la respuesta esperó al servicio de alertas`).toBe(0);
    },
    check: async (sent: string, response: string, expected: ExpectedAlerts) => {
      await vi.waitFor(() => {
        expect(received.length, `${sent}: alertas que salieron`).toBeGreaterThanOrEqual(expected.sent.length);
        for (const text of expected.logged ?? []) expect(logged.join("\n"), `${sent}: registro`).toContain(text);
      });
      await wait(TIME_FOR_ONE_ALERT_TOO_MANY_MILLISECONDS);
      expect(received.map(({ text }) => JSON.parse(text)), `${sent}: alertas que salieron`).toEqual(expected.sent);
      for (const { address, method, authorization, type, text } of received) {
        expect({ address, method, authorization, type }, `${sent}: cómo salió la alerta`).toEqual({ address: ALERTS_URL, method: "POST", authorization: `Bearer ${ALERTS_KEY}`, type: expect.stringMatching(/^application\/json\b/) });
        for (const hidden of expected.absent ?? []) expect(text, `${sent}: la alerta no tiene que llevar ${hidden}`).not.toContain(hidden);
      }
      const texts = [response, ...logged, ...received.map(({ text }) => text)];
      expect(texts.filter((text) => text.includes(ALERTS_KEY)), `${sent}: salió la clave de las alertas`).toEqual([]);
    },
    stop: () => {
      for (const spy of spies) spy.mockRestore();
      delete variables.ALERTS_URL;
      delete variables.ALERTS_KEY;
    },
  };
}
