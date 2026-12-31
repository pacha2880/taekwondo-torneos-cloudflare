import { evictDurableObject, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test, vi } from "vitest";
import { ControlledAlarm } from "../judge/alarm";
import { type Bindings, readBody, sentBy, withReadableToken } from "../judge/bindings";
import { EmailService, type SentEmail } from "../judge/email_service";
import type { Game } from "../judge/games";
import { FAMILY_USER, FIREBASE_PROJECT, google, standInForGoogle } from "../judge/google_keys";
import { LiveMessages } from "../judge/live_messages";
import { isExpectedValue, storedValue } from "../judge/passwords";
import { checkStart } from "../judge/start";
import { DATABASE_NAME } from "../src/index";
import { operations } from "../src/operations";
import { startAlertService } from "./alert_service";
import { cases } from "./index";
import { type Case, LAST_ETAG, NOW, operationsOf, PASSWORD_MARK, type Request, type Row, type Scene, type Wake, type WatchedMoment } from "./scene";

const { JUDGED_OPERATIONS } = env as Bindings;
const written = Object.keys(operations);
const requested = JUDGED_OPERATIONS ? JUDGED_OPERATIONS.split(",") : written;
const database = env.DATABASE.getByName(DATABASE_NAME);
const inStorage = <Result>(work: (storage: DurableObjectStorage) => Result) => runInDurableObject(database, (_, state) => work(state.storage));

function put(storage: DurableObjectStorage, scene: Scene) {
  storage.transactionSync(() => {
    const { sql } = storage;
    sql.exec("PRAGMA defer_foreign_keys = ON");
    const tables = sql.exec<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND sql LIKE '%STRICT%'").toArray();
    for (const { name } of tables) sql.exec(`DELETE FROM ${name}`);
    sql.exec("DELETE FROM sqlite_sequence");
    for (const [name] of [...storage.kv.list()]) storage.kv.delete(name);
    for (const [name, rows] of Object.entries(scene))
      for (const row of rows) sql.exec(`INSERT INTO ${name} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row).map(storedValue));
  });
}

const LONE_SURROGATE = /\\u(?=d[89a-f][0-9a-f]{2})/gi;
const withPrintableTexts = (value: unknown) => JSON.parse(JSON.stringify(value).replace(LONE_SURROGATE, "\\\\u"));
const SECONDS_TO_FILL_THE_LIMIT = 20;

async function waitForAMinuteWithRoom() {
  const second = (vi.getRealSystemTime() / 1000) % 60;
  if (second > 60 - SECONDS_TO_FILL_THE_LIMIT) await new Promise((resolve) => setTimeout(resolve, (61 - second) * 1000));
}

async function send({ method, path, who, body, authorization, contentType, connection, ifNoneMatch, at, idToken, afterSleeping }: Request, lastEtag = "") {
  if (afterSleeping) await evictDurableObject(database);
  if (at) vi.setSystemTime(new Date(at));
  const headers = new Headers();
  if (ifNoneMatch) headers.set("If-None-Match", ifNoneMatch.replace(LAST_ETAG, lastEtag));
  const credentials = authorization ?? (await sentBy(who, who?.startsWith(FAMILY_USER) ? new Date().toISOString() : NOW, idToken));
  if (credentials) headers.set("Authorization", credentials);
  if (connection) headers.set("CF-Connecting-IP", connection);
  if (body !== undefined && contentType !== null) headers.set("Content-Type", contentType ?? "application/json");
  return exports.default.fetch(new Request(`http://cases${path}`, { method, headers, redirect: "manual", body: contentType === null ? new TextEncoder().encode(body) : body }));
}

const UNEXPECTED_ERROR = 500;
const readExpectedBody = (status: number, text: string) => (status === UNEXPECTED_ERROR ? text : readBody(status, text));

async function whileStorageFails<Result>(failure: Error | undefined, work: () => Promise<Result>) {
  if (!failure) return work();
  const prototype = await inStorage(({ sql }) => Object.getPrototypeOf(sql) as SqlStorage);
  const exec = vi.spyOn(prototype, "exec").mockImplementation(() => {
    throw failure;
  });
  try {
    return await work();
  } finally {
    exec.mockRestore();
  }
}

async function checkWithAlerts(example: Case, emails?: EmailService) {
  if (!example.alerts) return check(example, undefined, emails);
  const variables = await runInDurableObject(database, (instance) => (instance as unknown as { env: object }).env);
  const service = startAlertService(variables, example.alerts);
  try {
    await check(example, service);
  } finally {
    service.stop();
  }
}

const TIMERS = ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] as const;

async function checkWithTimers(example: Case, emails?: EmailService) {
  if (!example.watched) return checkWithAlerts(example, emails);
  vi.useFakeTimers({ toFake: ["Date", ...TIMERS] });
  try {
    await check(example, undefined, emails);
  } finally {
    vi.useFakeTimers({ toFake: ["Date"] });
  }
}

const letTimePass = (seconds: number) => runInDurableObject(database, () => vi.advanceTimersByTimeAsync(seconds * 1000));

const usesGoogle = (requests: Request[]) => requests.some(({ who }) => who?.startsWith(FAMILY_USER));
const usesEmails = ({ wakes, settings, nextWake, watched = [] }: Case) => Boolean(wakes || settings || nextWake !== undefined || watched.some(({ wake }) => wake));
const ALREADY_DUE = 0;
const alarm = new ControlledAlarm(database);

const checkNextWake = (expected: string | null | undefined, moment: string) => {
  if (expected !== undefined) expect(alarm.time === null ? null : new Date(alarm.time).toISOString(), `${moment}: cuándo despierta de nuevo`).toBe(expected);
};

async function wakeUp({ at = NOW, settings, answers, sends, alerts = [], logged = [], nextWake }: Wake, emails: EmailService, privateTexts: string[]) {
  vi.setSystemTime(new Date(at));
  emails.configure(settings, answers);
  await alarm.ringIfDue(at);
  const moment = `vuelta de las ${at}`;
  const sent = emails.takeSent();
  expect(sent, `${moment}: correos que salen`).toMatchObject(sends);
  for (const [position, { sender }] of (sends as Partial<SentEmail>[]).entries()) if (sender) expect(sent[position]!.sender, `${moment}: quién envía`).toEqual(sender);
  await emails.checkAlerts((received) => expect(received, `${moment}: alertas`).toEqual(alerts));
  expect(emails.missingInTheLog(logged), `${moment}: falta en el registro`).toEqual([]);
  expect(emails.takeProblemsAndLeaks([...privateTexts, ...sent.map(({ to }) => to[0]!.email)]), moment).toEqual([]);
  checkNextWake(nextWake, moment);
}

const namesIn = ({ accounts = [], athletes = [] }: Scene) => [...accounts, ...athletes].flatMap(({ name, email }) => [name, email]).filter((text): text is string => typeof text === "string" && text !== "");

async function withoutProject(work: () => Promise<void>) {
  const variables = await runInDurableObject(database, (instance) => (instance as unknown as { env: Record<string, unknown> }).env);
  delete variables.FIREBASE_PROJECT_ID;
  try {
    await work();
  } finally {
    variables.FIREBASE_PROJECT_ID = FIREBASE_PROJECT;
  }
}

const checkWithGoogle = (example: Case) => (example.google?.withoutProject ? withoutProject(() => checkWithEmails(example)) : checkWithEmails(example));

async function checkWithEmails(example: Case) {
  if (!usesEmails(example)) return checkWithTimers(example);
  const emails = await EmailService.start(database);
  try {
    emails.configure(example.settings);
    alarm.time = example.wakes && !example.before ? ALREADY_DUE : null;
    const privateTexts = [...(example.privateTexts ?? []), ...namesIn(example.scene)];
    await checkWithTimers({ ...example, privateTexts }, emails);
    expect(emails.takeProblemsAndLeaks(privateTexts), "durante el pedido").toEqual([]);
  } finally {
    emails.stop();
  }
}

async function watch(response: Response, sent: string, moments: WatchedMoment[], wake: (moment: Wake) => Promise<void>) {
  const messages = new LiveMessages(response);
  try {
    for (const { after, wake: wakeMoment, seconds = 0, receives, closes = false } of moments) {
      if (after) expect((await send(after)).ok, `${sent}: ${after.method} ${after.path}`).toBe(true);
      if (wakeMoment) await wake(wakeMoment);
      if (seconds) await letTimePass(seconds);
      const moment = `${sent}: lo que llega ${after ? `tras ${after.method} ${after.path}` : wakeMoment ? "tras una vuelta" : seconds ? `tras ${seconds} segundos` : "al abrir"}`;
      expect(await messages.takeAll(receives.length), moment).toMatchObject(receives);
      if (closes) await messages.waitUntilClosed();
      expect(messages.isClosed, `${moment}: se cerró`).toBe(closes);
    }
  } finally {
    await messages.stop();
  }
  return messages.text;
}

async function check({ scene, before = [], request, status, body, headers = {}, absent = [], after = {}, passwords = {}, firstRound, laterRounds, storageFailure, alerts, watched, wakes = [], settings, nextWake, privateTexts = [], google: expectedGoogle, atOnce = 1, count = {} }: Case, alertService?: ReturnType<typeof startAlertService>, emails?: EmailService) {
  vi.setSystemTime(new Date(NOW));
  await inStorage((storage) => put(storage, scene));
  if (usesGoogle([...before, request])) await evictDurableObject(database);
  google.expect(expectedGoogle?.answers);
  if (before.some(({ connection }) => connection)) await waitForAMinuteWithRoom();
  let lastEtag = "";
  for (const previous of before) {
    const answer = await send(previous, lastEtag);
    await answer.arrayBuffer();
    if (previous.status) expect(answer.status, `${previous.method} ${previous.path}, antes del pedido`).toBe(previous.status);
    else expect(answer.ok).toBe(true);
    lastEtag = answer.headers.get("ETag") ?? lastEtag;
  }
  for (const wake of wakes) await wakeUp(wake, emails!, privateTexts);
  if (wakes.length) vi.setSystemTime(new Date(NOW));
  emails?.configure(settings);
  const [response, ...others] = await whileStorageFails(storageFailure, () => Promise.all(Array.from({ length: atOnce }, () => send(request, lastEtag)))) as [Response, ...Response[]];
  const sent = `${request.method} ${request.path} ${request.body ?? ""} (${request.authorization ?? request.who ?? "sin token"})`;
  const text = watched && response.ok ? await watch(response, sent, watched, (wake) => wakeUp(wake, emails!, privateTexts)) : await response.text();
  const otherTexts = await Promise.all(others.map(async (other) => ({ status: other.status, text: await other.text() })));
  alertService?.checkAnsweredFirst(sent);
  const received = watched && response.ok ? null : await withReadableToken(readExpectedBody(response.status, text), NOW);
  expect({ status: response.status, body: withPrintableTexts(received) }, sent).toMatchObject({ status, ...(body === undefined ? {} : { body: withPrintableTexts(body) }) });
  for (const other of otherTexts) expect(other, `${sent}: otro pedido a la vez`).toEqual({ status, text });
  if (expectedGoogle?.downloads !== undefined) expect(google.downloads, `${sent}: veces que se pidieron las claves a Google`).toBe(expectedGoogle.downloads);
  for (const [name, value] of Object.entries(headers)) expect(response.headers.get(name), `${sent}: cabecera ${name}`).toBe(value.replace(LAST_ETAG, lastEtag));
  expect(response.headers.get("ETag") ?? '"no lleva"', `${sent}: un ETag va entre comillas`).toMatch(/^"[^"]+"$/);
  for (const hidden of absent) expect(text, `${sent}: no tiene que salir ${hidden}`).not.toContain(hidden);
  checkNextWake(nextWake, sent);
  if (alerts) await alertService?.check(sent, text, alerts);
  await inStorage((storage) => {
    const { sql } = storage;
    for (const [table, rows] of Object.entries(after))
      for (const [id, expected] of Object.entries(rows)) expect(sql.exec<Row>(`SELECT * FROM ${table} WHERE id = ?`, Number(id)).toArray()[0], `${sent}: tabla ${table}, fila ${id}`).toMatchObject(expected);
    for (const [table, rows] of Object.entries(count)) expect(sql.exec<{ rows: number }>(`SELECT count(*) AS rows FROM ${table}`).one().rows, `${sent}: filas en ${table}`).toBe(rows);
    for (const [id, password] of Object.entries(passwords)) {
      const { password_hash } = sql.exec<{ password_hash: string }>("SELECT password_hash FROM team_users WHERE id = ?", Number(id)).one();
      expect(isExpectedValue(PASSWORD_MARK + password, password_hash), `${sent}: la contraseña guardada del usuario ${id} no es ${password}, o no tiene la forma de rules/data.md`).toBe(true);
    }
    const hashes = Object.keys(passwords).map((id) => sql.exec<{ password_hash: string }>("SELECT password_hash FROM team_users WHERE id = ?", Number(id)).one().password_hash);
    expect(new Set(hashes).size, `${sent}: dos contraseñas quedaron guardadas igual; la sal es distinta cada vez`).toBe(hashes.length);
    const statuses = (condition: string) => sql.exec<{ status: string }>(`SELECT status FROM matches WHERE round_number ${condition} ORDER BY id`).toArray().map((match) => match.status);
    if (firstRound) expect(statuses("= 1"), `${sent}: primera ronda`).toEqual(firstRound);
    if (laterRounds) expect(statuses("> 1"), `${sent}: rondas siguientes`).toEqual(laterRounds);
    if (request.operation === "start_tournament" && status === 200) {
      const areaBefore = new Map(scene.categories!.map(({ id, area_id }) => [id as number, area_id as number | null]));
      checkStart({ tournament_id: 1 } as Game, areaBefore, sql, NOW);
    }
  });
}

vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(new Date(NOW));

await alarm.takeControl();
standInForGoogle();

test("lo que se prueba está escrito", () => {
  expect(requested.filter((operation) => !written.includes(operation)), "faltan en src/operations/index.ts").toEqual([]);
});

for (const example of cases.filter((candidate) => operationsOf(candidate).every((operation) => requested.includes(operation))))
  test(example.id, async () => {
    for (let attempt = 0; attempt < (example.repeat ?? 1); attempt++) await checkWithGoogle(example);
  });
