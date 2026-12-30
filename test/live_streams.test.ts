import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { hall, pending } from "../cases/areas";
import { callMatch, moveMatch, watchLive } from "../cases/requests";
import { loadRound, NOW, podiums, type Request as Sent } from "../cases/scene";
import { sentBy } from "../judge/bindings";
import { createApi } from "../src/api";

type Ask = (request: Sent) => Promise<Response>;

const TIMERS = ["Date", "setTimeout", "clearTimeout"] as const;
const LONGEST_TEST_MILLISECONDS = 5000;
const FIRST_LOOK = /^retry: 3000\n\nevent: snapshot\ndata: .*\n\n$/;

beforeEach(() => vi.useFakeTimers({ toFake: [...TIMERS], now: new Date(NOW) }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const inATournament = (name: string, work: (ask: Ask, storage: DurableObjectStorage) => Promise<void>) =>
  runInDurableObject(env.DATABASE.getByName(name), async (_, { storage }) => {
    storage.transactionSync(() => {
      storage.sql.exec("PRAGMA defer_foreign_keys = ON");
      for (const [table, rows] of Object.entries(hall([...pending(1, [1, 1], [2, 1]), ...pending(2, [3, 2])])))
        for (const row of rows) storage.sql.exec(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));
    });
    const api = createApi(storage, env);
    await work(async ({ method, path, who, body }) => {
      const credentials = await sentBy(who, NOW);
      return api.request(path, { method, body, headers: { "Content-Type": "application/json", ...(credentials && { Authorization: credentials }) } });
    }, storage);
  });

async function openStream(ask: Ask) {
  const reader = (await ask(watchLive())).body!.pipeThrough(new TextDecoderStream()).getReader();
  expect((await reader.read()).value).toMatch(FIRST_LOOK);
  return reader;
}

const areaEvent = (changes: object) => expect.objectContaining({ next_matches: expect.arrayContaining([expect.objectContaining(changes)]) });
const readArea = (text: string | undefined) => JSON.parse(/^event: area\ndata: (.*)\n\n$/.exec(text!)![1]!);

test("dos conexiones reciben lo mismo", () =>
  inATournament("dos conexiones", async (ask) => {
    const [first, second] = [await openStream(ask), await openStream(ask)];
    expect((await ask(callMatch(1))).status).toBe(200);
    const { value } = await first.read();
    expect(readArea(value)).toEqual(areaEvent({ id: 1, phase: "called" }));
    expect((await second.read()).value).toBe(value);
  }), LONGEST_TEST_MILLISECONDS);

test("una conexión que se va no deja relojes y no rompe a la otra", () =>
  inATournament("una se va", async (ask) => {
    const [leaving, staying] = [await openStream(ask), await openStream(ask)];
    const timersOfTwo = vi.getTimerCount();
    await leaving.cancel();
    expect(vi.getTimerCount()).toBe(timersOfTwo / 2);
    expect((await ask(callMatch(1))).status).toBe(200);
    expect(readArea((await staying.read()).value)).toEqual(areaEvent({ id: 1, phase: "called" }));
    await staying.cancel();
    expect(vi.getTimerCount()).toBe(0);
  }), LONGEST_TEST_MILLISECONDS);

test("una conexión que no lee recibe solo lo último, y ningún ping acumulado", () =>
  inATournament("una no lee", async (ask) => {
    const reader = (await ask(watchLive())).body!.getReader();
    for (const change of [callMatch(1), callMatch(2), moveMatch({ area_id: 2 })]) expect((await ask(change)).ok).toBe(true);
    await vi.advanceTimersByTimeAsync(60_000);
    const read = async () => new TextDecoder().decode((await reader.read()).value);
    expect(await read()).toMatch(FIRST_LOOK);
    const latest = (await read()).split("\n\n").slice(0, -1);
    expect(latest.map((event) => readArea(`${event}\n\n`))).toMatchObject([
      { id: 1, next_matches: [{ id: 2, phase: "called" }] },
      { id: 2, next_matches: [{ id: 3 }, { id: 1, phase: "called" }] },
    ]);
  }), LONGEST_TEST_MILLISECONDS);

test("si leer la foto falla después de guardar un round, el round responde 201 y las conexiones se cierran", () =>
  inATournament("falla al avisar", async (ask, storage) => {
    const [first, second] = [await openStream(ask), await openStream(ask)];
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const failure = new Error("falla inventada");
    const { exec } = storage.sql;
    vi.spyOn(Object.getPrototypeOf(storage.sql) as SqlStorage, "exec").mockImplementation(function (this: SqlStorage, query: string, ...values: SqlStorageValue[]) {
      if (query.includes("WHERE matches.bracket_id")) throw failure;
      return exec.call(this, query, ...values);
    } as SqlStorage["exec"]);
    expect((await ask(loadRound(1, 1, 5, 3))).status).toBe(201);
    expect([(await first.read()).done, (await second.read()).done]).toEqual([true, true]);
    expect(logged.mock.calls).toEqual([[failure]]);
    expect(vi.getTimerCount()).toBe(0);
  }), LONGEST_TEST_MILLISECONDS);

test("ver los podios guarda el cálculo y no manda nada", () =>
  inATournament("ver los podios", async (ask) => {
    const reader = await openStream(ask);
    expect((await ask(podiums())).status).toBe(200);
    expect((await ask(callMatch(3))).status).toBe(200);
    expect(readArea((await reader.read()).value)).toEqual(areaEvent({ id: 3, phase: "called" }));
  }), LONGEST_TEST_MILLISECONDS);
