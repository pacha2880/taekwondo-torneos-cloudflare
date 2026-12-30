import { runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test, vi } from "vitest";
import { type Bindings, readBody, sentBy, withReadableToken } from "../judge/bindings";
import type { Game } from "../judge/games";
import { LiveMessages } from "../judge/live_messages";
import { isExpectedValue, storedValue } from "../judge/passwords";
import { checkStart } from "../judge/start";
import { DATABASE_NAME } from "../src/index";
import { operations } from "../src/operations";
import { startAlertService } from "./alert_service";
import { cases } from "./index";
import { type Case, LAST_ETAG, NOW, operationsOf, PASSWORD_MARK, type Request, type Row, type Scene, type WatchedMoment } from "./scene";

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

async function send({ method, path, who, body, authorization, contentType, connection, ifNoneMatch, at }: Request, lastEtag = "") {
  if (at) vi.setSystemTime(new Date(at));
  const headers = new Headers();
  if (ifNoneMatch) headers.set("If-None-Match", ifNoneMatch.replace(LAST_ETAG, lastEtag));
  const credentials = authorization ?? (await sentBy(who, NOW));
  if (credentials) headers.set("Authorization", credentials);
  if (connection) headers.set("CF-Connecting-IP", connection);
  if (body !== undefined && contentType !== null) headers.set("Content-Type", contentType ?? "application/json");
  return exports.default.fetch(new Request(`http://cases${path}`, { method, headers, body: contentType === null ? new TextEncoder().encode(body) : body }));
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

async function checkWithAlerts(example: Case) {
  if (!example.alerts) return check(example);
  const variables = await runInDurableObject(database, (instance) => (instance as unknown as { env: object }).env);
  const service = startAlertService(variables, example.alerts);
  try {
    await check(example, service);
  } finally {
    service.stop();
  }
}

const TIMERS = ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] as const;

async function checkWithTimers(example: Case) {
  if (!example.watched) return checkWithAlerts(example);
  vi.useFakeTimers({ toFake: ["Date", ...TIMERS] });
  try {
    await check(example);
  } finally {
    vi.useFakeTimers({ toFake: ["Date"] });
  }
}

const letTimePass = (seconds: number) => runInDurableObject(database, () => vi.advanceTimersByTimeAsync(seconds * 1000));

async function watch(response: Response, sent: string, moments: WatchedMoment[]) {
  const messages = new LiveMessages(response);
  try {
    for (const { after, seconds = 0, receives, closes = false } of moments) {
      if (after) expect((await send(after)).ok, `${sent}: ${after.method} ${after.path}`).toBe(true);
      if (seconds) await letTimePass(seconds);
      const moment = `${sent}: lo que llega ${after ? `tras ${after.method} ${after.path}` : seconds ? `tras ${seconds} segundos` : "al abrir"}`;
      expect(await messages.takeAll(receives.length), moment).toMatchObject(receives);
      if (closes) await messages.waitUntilClosed();
      expect(messages.isClosed, `${moment}: se cerró`).toBe(closes);
    }
  } finally {
    await messages.stop();
  }
  return messages.text;
}

async function check({ scene, before = [], request, status, body, headers = {}, absent = [], after = {}, passwords = {}, firstRound, laterRounds, storageFailure, alerts, watched }: Case, alertService?: ReturnType<typeof startAlertService>) {
  vi.setSystemTime(new Date(NOW));
  await inStorage((storage) => put(storage, scene));
  if (before.some(({ connection }) => connection)) await waitForAMinuteWithRoom();
  let lastEtag = "";
  for (const previous of before) {
    const answer = await send(previous, lastEtag);
    expect(answer.ok).toBe(true);
    await answer.arrayBuffer();
    lastEtag = answer.headers.get("ETag") ?? lastEtag;
  }
  const response = await whileStorageFails(storageFailure, () => send(request, lastEtag));
  const sent = `${request.method} ${request.path} ${request.body ?? ""} (${request.authorization ?? request.who ?? "sin token"})`;
  const text = watched && response.ok ? await watch(response, sent, watched) : await response.text();
  alertService?.checkAnsweredFirst(sent);
  const received = watched && response.ok ? null : await withReadableToken(readExpectedBody(response.status, text), NOW);
  expect({ status: response.status, body: withPrintableTexts(received) }, sent).toMatchObject({ status, ...(body === undefined ? {} : { body: withPrintableTexts(body) }) });
  for (const [name, value] of Object.entries(headers)) expect(response.headers.get(name), `${sent}: cabecera ${name}`).toBe(value.replace(LAST_ETAG, lastEtag));
  expect(response.headers.get("ETag") ?? '"no lleva"', `${sent}: un ETag va entre comillas`).toMatch(/^"[^"]+"$/);
  for (const hidden of absent) expect(text, `${sent}: no tiene que salir ${hidden}`).not.toContain(hidden);
  if (alerts) await alertService?.check(sent, text, alerts);
  await inStorage((storage) => {
    const { sql } = storage;
    for (const [table, rows] of Object.entries(after))
      for (const [id, expected] of Object.entries(rows)) expect(sql.exec<Row>(`SELECT * FROM ${table} WHERE id = ?`, Number(id)).toArray()[0], `${sent}: tabla ${table}, fila ${id}`).toMatchObject(expected);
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

test("lo que se prueba está escrito", () => {
  expect(requested.filter((operation) => !written.includes(operation)), "faltan en src/operations/index.ts").toEqual([]);
});

for (const example of cases.filter((candidate) => operationsOf(candidate).every((operation) => requested.includes(operation))))
  test(example.id, async () => {
    for (let attempt = 0; attempt < (example.repeat ?? 1); attempt++) await checkWithTimers(example);
  });
