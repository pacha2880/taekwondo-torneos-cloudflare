import { runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test, vi } from "vitest";
import { type Bindings, sentBy } from "../judge/bindings";
import type { Game } from "../judge/games";
import { checkStart } from "../judge/start";
import { DATABASE_NAME } from "../src/index";
import { operations } from "../src/operations";
import { cases } from "./index";
import { type Case, NOW, type Request, type Row, type Scene } from "./scene";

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
      for (const row of rows) sql.exec(`INSERT INTO ${name} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));
  });
}

async function send({ method, path, who, body, authorization, contentType }: Request) {
  const headers = new Headers();
  const credentials = authorization ?? (await sentBy(who, NOW));
  if (credentials) headers.set("Authorization", credentials);
  if (body !== undefined && contentType !== null) headers.set("Content-Type", "application/json");
  return exports.default.fetch(new Request(`http://cases${path}`, { method, headers, body: contentType === null ? new TextEncoder().encode(body) : body }));
}

async function check({ scene, before = [], request, status, body, headers = {}, absent = [], after = {}, firstRound, laterRounds }: Case) {
  await inStorage((storage) => put(storage, scene));
  for (const previous of before) expect((await send(previous)).ok).toBe(true);
  const response = await send(request);
  const text = await response.text();
  const received = JSON.parse(text);
  const sent = `${request.method} ${request.path} ${request.body ?? ""} (${request.authorization ?? request.who ?? "sin token"})`;
  expect({ status: response.status, body: received }, sent).toMatchObject({ status, ...(body === undefined ? {} : { body }) });
  for (const [name, value] of Object.entries(headers)) expect(response.headers.get(name), `${sent}: cabecera ${name}`).toBe(value);
  for (const hidden of absent) expect(text, `${sent}: no tiene que salir ${hidden}`).not.toContain(hidden);
  await inStorage((storage) => {
    const { sql } = storage;
    for (const [table, rows] of Object.entries(after))
      for (const [id, expected] of Object.entries(rows)) expect(sql.exec<Row>(`SELECT * FROM ${table} WHERE id = ?`, Number(id)).toArray()[0], `${sent}: tabla ${table}, fila ${id}`).toMatchObject(expected);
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

for (const example of cases.filter(({ request, before = [] }) => [request, ...before].every(({ operation }) => requested.includes(operation))))
  test(example.id, async () => {
    for (let attempt = 0; attempt < (example.repeat ?? 1); attempt++) await check(example);
  });
