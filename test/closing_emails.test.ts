import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, expect, test, vi } from "vitest";
import { hall, pending } from "../cases/areas";
import { closeRegistration, editTournament, openRegistration, retryOutbox } from "../cases/requests";
import { athlete, registration, type Row, type Scene, scene, tournament } from "../cases/scene";
import { sentBy } from "../judge/bindings";
import { createApi } from "../src/api";
import { ClosingEmails } from "../src/closing_emails";
import { scheduleAfterChangingTournament } from "../src/closing_rounds";
import { sendEmail } from "../src/email_service";
import { Database } from "../src/index";
import { LiveBoards } from "../src/live_boards";
import { LiveStreams } from "../src/live_streams";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const SETTINGS = { BREVO_API_KEY: "clave-inventada", MAIL_FROM: "avisos@torneo.example", ALERTS_URL: "https://alertas.example/alert", ALERTS_KEY: "clave-de-alertas-inventada" };

const stored = (time: number) => `${new Date(time).toISOString().replace("T", " ").replace("Z", "")}000`;
const familyOfOne = (more: Scene = {}): Scene =>
  scene({
    tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline: stored(Date.now() - HOUR) })],
    accounts: [{ id: 1, firebase_uid: "uid-1", email: "familia@torneo.example", name: "Familia Inventada", is_active: 1, created_at: stored(0) }],
    athletes: [{ ...athlete(1, 1), account_id: 1 }],
    registrations: [registration(1)],
    ...more,
  });

const inADatabase = (name: string, from: Scene, work: (round: { storage: DurableObjectStorage; state: DurableObjectState; liveBoards: LiveBoards; liveStreams: LiveStreams; run: () => Promise<void> }) => Promise<void>) =>
  runInDurableObject(env.DATABASE.getByName(name), async (_, state) => {
    const { storage } = state;
    storage.transactionSync(() => {
      storage.sql.exec("PRAGMA defer_foreign_keys = ON");
      for (const [table, rows] of Object.entries(from) as [string, Row[]][])
        for (const row of rows) storage.sql.exec(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));
    });
    const liveBoards = new LiveBoards(storage);
    const liveStreams = new LiveStreams(liveBoards);
    await work({ storage, state, liveBoards, liveStreams, run: () => new ClosingEmails(storage, { ...env, ...SETTINGS }, liveBoards, liveStreams).runRound() });
    await storage.deleteAlarm();
  });

const answering = (answer: () => Promise<Response>) => vi.spyOn(globalThis, "fetch").mockImplementation(answer);
const accepted = async () => Response.json({}, { status: 201 });
const spyOnQueries = ({ sql }: DurableObjectStorage, look: (query: string) => void) => {
  const { exec } = sql;
  return vi.spyOn(Object.getPrototypeOf(sql) as SqlStorage, "exec").mockImplementation(function (this: SqlStorage, query: string, ...values: SqlStorageValue[]) {
    look(query);
    return exec.call(this, query, ...values);
  } as SqlStorage["exec"]);
};

afterEach(() => vi.restoreAllMocks());

test("Brevo se abandona a los 10 segundos", async () => {
  const deadline = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(deadline.signal);
  vi.spyOn(globalThis, "fetch").mockImplementation((_, init) => new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal?.reason))));
  const sending = sendEmail({ key: "clave-inventada", sender: { email: "avisos@torneo.example" } }, { to_email: "familia@torneo.example", subject: "Asunto", body: "Texto" });
  expect(timeout.mock.calls).toEqual([[10_000]]);
  expect(await Promise.race([sending, new Promise((resolve) => setTimeout(resolve, 20, "sigue esperando"))])).toBe("sigue esperando");
  deadline.abort(new DOMException("tardó", "TimeoutError"));
  expect(await sending).toEqual({ reason: "No se pudo contactar a Brevo", message: null, isKeyRejected: false, isUnavailable: true });
});

test("un error inesperado en la vuelta avisa y deja puesta la próxima", () =>
  inADatabase("falla la vuelta", familyOfOne(), async ({ storage, run }) => {
    const failure = new TypeError("falla inventada");
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const sent = answering(accepted);
    const queries = spyOnQueries(storage, (query) => {
      if (query.includes("FROM outbox_emails")) throw failure;
    });
    const before = Date.now();
    await run();
    queries.mockRestore();
    const alarm = (await storage.getAlarm())!;
    expect(alarm).toBeGreaterThanOrEqual(before + MINUTE);
    expect(alarm).toBeLessThanOrEqual(Date.now() + MINUTE);
    expect(logged.mock.calls).toEqual([[failure]]);
    expect(sent.mock.calls.map(([, init]) => JSON.parse(init!.body as string))).toEqual([
      { nivel: "error", titulo: "Error en los correos de cierre: TypeError", detalle: "closing_emails", clave: "TypeError@closing_emails" },
    ]);
  }));

test("un objeto que despierta sin alarma la pone para el torneo por cerrar", () =>
  inADatabase("despierta sin alarma", {}, async ({ storage, state }) => {
    const deadline = Date.now() + HOUR;
    const wake = async () => {
      new Database(state, env);
      await state.blockConcurrencyWhile(async () => {});
      return storage.getAlarm();
    };
    expect(await wake()).toBeNull();
    for (const row of [tournament(1, "DRAFT", { registration_deadline: stored(deadline - MINUTE) }), tournament(2, "REGISTRATION_OPEN", { registration_deadline: stored(deadline) })])
      storage.sql.exec(`INSERT INTO tournaments (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));
    expect(await wake()).toBe(deadline);
    await storage.setAlarm(deadline + HOUR);
    expect(await wake()).toBe(deadline + HOUR);
  }));

test("con alguien mirando la pantalla en vivo, enviar un correo no lee los combates de nuevo", () => {
  const families = familyOfOne();
  const board = hall(pending(1, [1, 1], [2, 1]));
  const watched: Scene = { ...families, ...board, accounts: families.accounts!, outbox_emails: [{ id: 1, tournament_id: 1, account_id: 1, to_email: "familia@torneo.example", subject: "Asunto", body: "Texto", status: "PENDING", attempts: 0, created_at: stored(0) }] };
  return inADatabase("alguien mira", watched, async ({ storage, liveBoards, liveStreams, run }) => {
    const reader = liveStreams.open(liveBoards.find(1)).getReader();
    const sent = answering(accepted);
    const readings: string[] = [];
    const queries = spyOnQueries(storage, (query) => void readings.push(query));
    await run();
    queries.mockRestore();
    expect(sent).toHaveBeenCalledTimes(1);
    expect(storage.sql.exec("SELECT status FROM outbox_emails").toArray()).toEqual([{ status: "SENT" }]);
    expect(readings.filter((query) => query.includes("matches"))).toEqual([]);
    await reader.cancel();
  });
});

test("un reintento pedido durante una vuelta no espera un minuto", () =>
  inADatabase("reintento a la vez", familyOfOne(), async ({ storage, run }) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const askedFor = Date.now() + 30_000;
    answering(async () => {
      await storage.setAlarm(askedFor);
      return Response.json({}, { status: 400 });
    });
    await run();
    expect(await storage.getAlarm()).toBe(askedFor);
  }));

test("un torneo que no se pudo armar no atrasa al que cierra antes de un minuto", () => {
  const closing = Date.now() + 40_000;
  const tournaments = [tournament(1, "REGISTRATION_OPEN", { registration_deadline: stored(Date.now() - HOUR) }), tournament(2, "REGISTRATION_OPEN", { registration_deadline: stored(closing) })];
  return inADatabase("uno falla y otro cierra", familyOfOne({ tournaments }), async ({ storage, run }) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    answering(accepted);
    const queries = spyOnQueries(storage, (query) => {
      if (query.startsWith("INSERT INTO outbox_emails")) throw new Error("falla inventada");
    });
    await run();
    queries.mockRestore();
    expect(await storage.getAlarm()).toBe(closing);
  });
});

test("si se edita un torneo durante una vuelta y el objeto muere, los pendientes no quedan olvidados", () => {
  const emails = [{ id: 1, tournament_id: 1, to_email: "familia@torneo.example", subject: "Asunto", body: "Texto", status: "PENDING", attempts: 0, created_at: stored(0) }];
  const tournaments = [tournament(1, "REGISTRATION_OPEN", { registration_deadline: stored(Date.now() + HOUR) })];
  return inADatabase("edición a la vez", familyOfOne({ tournaments, outbox_emails: emails }), async ({ storage }) => {
    await scheduleAfterChangingTournament(storage, { ...env, ...SETTINGS });
    expect(await storage.getAlarm()).toBeLessThanOrEqual(Date.now() + MINUTE);
  });
});

const LATEST_ALARM = Date.parse("2189-01-01T00:00:00Z");

test.each([
  ["un milisegundo antes del límite", LATEST_ALARM - 1, LATEST_ALARM - 1],
  ["justo en el límite", LATEST_ALARM, LATEST_ALARM],
  ["un milisegundo después del límite", LATEST_ALARM + 1, LATEST_ALARM],
  ["el año 2926, por un dedazo", Date.parse("2926-12-10T00:00:00Z"), LATEST_ALARM],
  ["el último año posible", Date.parse("9999-12-30T23:59:59Z"), LATEST_ALARM],
])("Cloudflare no pone alarmas muy lejanas, y la fecha límite puede ser posterior: %s", (name, deadline, alarm) =>
  inADatabase(name, familyOfOne({ tournaments: [tournament(1, "DRAFT", { date: "9999-12-31", registration_deadline: stored(deadline) })] }), async ({ storage, state }) => {
    const credentials = (await sentBy("admin", new Date().toISOString()))!;
    const opened = await createApi(storage, env).request("/api/v1/tournaments/1/open-registration", { method: "POST", headers: { Authorization: credentials } });
    expect(opened.status).toBe(200);
    expect(await storage.getAlarm()).toBe(alarm);
    await storage.deleteAlarm();
    new Database(state, env);
    await state.blockConcurrencyWhile(async () => {});
    expect(await storage.getAlarm()).toBe(alarm);
  }));

test("una vuelta con un torneo que cierra después del límite deja puesta la próxima sin fallar", () =>
  inADatabase("vuelta con uno lejano", familyOfOne({ tournaments: [tournament(1, "REGISTRATION_OPEN", { date: "9999-12-31", registration_deadline: "2926-12-10 00:00:00.000000" })] }), async ({ storage, run }) => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await run();
    expect(logged).not.toHaveBeenCalled();
    expect(await storage.getAlarm()).toBe(LATEST_ALARM);
  }));

const inTwoDays = Date.now() + 48 * HOUR;
const yearsAhead = { date: "2099-12-31", registration_deadline: stored(inTwoDays) };
const heldEmail = { id: 1, tournament_id: 1, account_id: 1, to_email: "familia@torneo.example", subject: "Asunto", body: "Texto", status: "HELD", attempts: 0, created_at: stored(0) };

test.each([
  ["abrir las inscripciones", openRegistration(), familyOfOne({ tournaments: [tournament(1, "DRAFT", yearsAhead)] })],
  ["cerrar las inscripciones", closeRegistration(), familyOfOne({ tournaments: [tournament(1, "REGISTRATION_OPEN", yearsAhead)] })],
  ["editar un torneo", editTournament({ name: "Otro nombre" }), familyOfOne({ tournaments: [tournament(1, "REGISTRATION_OPEN", yearsAhead)] })],
  ["reintentar los correos", retryOutbox(), familyOfOne({ outbox_emails: [heldEmail] })],
])("si no se puede poner la alarma, no queda nada guardado: %s", (name, { method, path, body }, from) =>
  inADatabase(`sin alarma al ${name}`, from, async ({ storage }) => {
    const readSaved = () => ["tournaments", "outbox_emails"].map((table) => storage.sql.exec(`SELECT * FROM ${table}`).toArray());
    const before = readSaved();
    vi.spyOn(console, "error").mockImplementation(() => {});
    answering(accepted);
    vi.spyOn(Object.getPrototypeOf(storage) as DurableObjectStorage, "setAlarm").mockRejectedValue(new Error("falla inventada"));
    const headers = { Authorization: (await sentBy("admin", new Date().toISOString()))!, "Content-Type": "application/json" };
    const answer = await createApi(storage, { ...env, ...SETTINGS }).request(path, { method, headers, body });
    expect(answer.status).toBe(500);
    expect(readSaved()).toEqual(before);
  }));
