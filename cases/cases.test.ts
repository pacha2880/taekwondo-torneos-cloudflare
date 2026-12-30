import { runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test, vi } from "vitest";
import { type Bindings, readBody, sentBy, withReadableToken } from "../judge/bindings";
import type { Game } from "../judge/games";
import { isExpectedValue, storedValue } from "../judge/passwords";
import { checkStart } from "../judge/start";
import { DATABASE_NAME } from "../src/index";
import { operations } from "../src/operations";
import { startAlertService } from "./alert_service";
import { cases } from "./index";
import { type Case, NOW, operationsOf, PASSWORD_MARK, type Request, type Row, type Scene } from "./scene";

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

async function send({ method, path, who, body, authorization, contentType, connection }: Request) {
  const headers = new Headers();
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

async function check({ scene, before = [], request, status, body, headers = {}, absent = [], after = {}, passwords = {}, firstRound, laterRounds, storageFailure, alerts }: Case, alertService?: ReturnType<typeof startAlertService>) {
  vi.setSystemTime(new Date(NOW));
  await inStorage((storage) => put(storage, scene));
  if (before.some(({ connection }) => connection)) await waitForAMinuteWithRoom();
  for (const previous of before) expect((await send(previous)).ok).toBe(true);
  const response = await whileStorageFails(storageFailure, () => send(request));
  const text = await response.text();
  const sent = `${request.method} ${request.path} ${request.body ?? ""} (${request.authorization ?? request.who ?? "sin token"})`;
  alertService?.checkAnsweredFirst(sent);
  const received = await withReadableToken(readExpectedBody(response.status, text), NOW);
  expect({ status: response.status, body: withPrintableTexts(received) }, sent).toMatchObject({ status, ...(body === undefined ? {} : { body: withPrintableTexts(body) }) });
  for (const [name, value] of Object.entries(headers)) expect(response.headers.get(name), `${sent}: cabecera ${name}`).toBe(value);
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
    for (let attempt = 0; attempt < (example.repeat ?? 1); attempt++) await checkWithAlerts(example);
  });
