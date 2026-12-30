import { runInDurableObject } from "cloudflare:test";
import { inspect } from "node:util";
import { vi } from "vitest";
import type { Database } from "../src/index";
import { google } from "./google_keys";

const BREVO = "https://api.brevo.com/v3/smtp/email";
const DEFAULT_SETTINGS = {
  BREVO_API_KEY: "clave-de-correos-del-juez",
  MAIL_FROM: "Copa Inventada <avisos@torneo.example>",
  ORGANIZER_EMAIL: "organizador@torneo.example",
  ALERTS_URL: "https://alertas.example/alert",
  ALERTS_KEY: "clave-de-alertas-del-juez",
};
const TIME_FOR_ONE_ALERT_TOO_MANY_MILLISECONDS = 30;
const realSetTimeout = setTimeout;
const SECRETS = [DEFAULT_SETTINGS.BREVO_API_KEY, DEFAULT_SETTINGS.ALERTS_KEY];

export type EmailSettings = Partial<Record<keyof typeof DEFAULT_SETTINGS, string | null>>;
export type EmailAnswer = { status: number; message?: string } | "unreachable";
export type SentEmail = { sender: { email: string; name?: string }; to: { email: string }[]; subject: string; textContent: string; htmlContent: string };

function readable(value: unknown): string {
  if (value instanceof Error) return [value, value.stack, inspect(value, { depth: null })].join(" ");
  return typeof value === "string" ? value : inspect(value, { depth: null });
}

export class EmailService {
  readonly #variables: Record<string, unknown>;
  #answers: Record<string, EmailAnswer> = {};
  #sent: SentEmail[] = [];
  #alerts: unknown[] = [];
  #problems: string[] = [];
  #logged: string[] = [];
  #spies: { mockRestore: () => void }[] = [];

  private constructor(variables: Record<string, unknown>) {
    this.#variables = variables;
  }

  static async start(database: DurableObjectStub<Database>) {
    const service = new EmailService(await runInDurableObject(database, (instance) => (instance as unknown as { env: Record<string, unknown> }).env));
    const note = (...values: unknown[]) => void service.#logged.push(values.map(readable).join(" "));
    service.#spies = [
      ...(["error", "warn", "log", "info", "debug"] as const).map((method) => vi.spyOn(console, method).mockImplementation(note)),
      vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => (await google.answer(input, init)) ?? service.#receive(new Request(input, init))),
    ];
    return service;
  }

  configure(settings: EmailSettings = {}, answers: Record<string, EmailAnswer> = {}) {
    this.#answers = answers;
    for (const [name, value] of Object.entries({ ...DEFAULT_SETTINGS, ...settings })) {
      if (value === null) delete this.#variables[name];
      else this.#variables[name] = value;
    }
  }

  async #receive(request: Request) {
    const text = await request.text();
    if (request.url === DEFAULT_SETTINGS.ALERTS_URL) {
      this.#alerts.push(JSON.parse(text));
      if (request.headers.get("Authorization") !== `Bearer ${DEFAULT_SETTINGS.ALERTS_KEY}`) this.#problems.push("una alerta salió sin su clave");
      return Response.json({ ok: true });
    }
    if (request.url !== BREVO || request.method !== "POST") throw new Error(`pedido inesperado: ${request.method} ${request.url}`);
    if (request.headers.get("api-key") !== DEFAULT_SETTINGS.BREVO_API_KEY) this.#problems.push("un correo salió sin la clave en la cabecera api-key");
    if (!request.headers.get("Content-Type")?.startsWith("application/json")) this.#problems.push("un correo salió sin Content-Type: application/json");
    const email = JSON.parse(text) as SentEmail;
    this.#sent.push(email);
    const answer = this.#answers[email.to[0]!.email] ?? { status: 201 };
    if (answer === "unreachable") throw new TypeError("Network connection lost.");
    if (answer.status < 400 && answer.status >= 300 && request.redirect !== "manual") return Response.json({ messageId: "otra dirección" }, { status: 201 });
    const headers = answer.status < 400 && answer.status >= 300 ? { Location: "https://otra.example/" } : undefined;
    return Response.json(answer.message === undefined ? {} : { message: answer.message }, { status: answer.status, headers });
  }

  takeSent() {
    return this.#sent.splice(0);
  }

  async checkAlerts(check: (alerts: unknown[]) => void) {
    await vi.waitFor(() => check(this.#alerts));
    await new Promise((resolve) => realSetTimeout(resolve, TIME_FOR_ONE_ALERT_TOO_MANY_MILLISECONDS));
    check(this.#alerts);
  }

  missingInTheLog = (texts: string[]) => texts.filter((text) => !this.#logged.some((written) => written.includes(text)));

  takeProblemsAndLeaks(privateTexts: string[]) {
    const outside = [...this.#logged, ...this.#alerts.map((alert) => JSON.stringify(alert))];
    const leaked = [...SECRETS, ...privateTexts].filter((text) => outside.some((written) => written.includes(text)));
    this.#logged = [];
    this.#alerts = [];
    return [...this.#problems.splice(0), ...leaked.map((text) => `salió en un registro o en una alerta: ${text}`)];
  }

  stop() {
    for (const spy of this.#spies) spy.mockRestore();
    for (const name of Object.keys(DEFAULT_SETTINGS)) delete this.#variables[name];
  }
}
