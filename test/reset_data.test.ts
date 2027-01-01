import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { scene } from "../cases/scene";
import { Database } from "../src/index";

const KEY = "clave-inventada-para-reiniciar";
const TOMORROW = 86_400_000;
const OPEN = { ...env, TEST_DATA: "yes", RESET_KEY: KEY } as Env;

const ask = (database: Database, method: string, path: string, credential: string | null = KEY, body?: object) =>
  database.fetch(new Request(`http://api${path}`, { method, headers: { ...(credential !== null && { Authorization: `Bearer ${credential}` }), "Content-Type": "application/json" }, body: body && JSON.stringify(body) }));

const describe = async (storage: DurableObjectStorage) => {
  const { sql, kv } = storage;
  const objects = sql.exec<{ type: string; name: string; sql: string }>("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE '\\_cf%' ESCAPE '\\' ORDER BY type, name").toArray();
  const rows = objects.filter(({ type }) => type === "table").map(({ name }) => [name, sql.exec(`SELECT * FROM ${name}`).toArray()]);
  return { objects, rows, keys: [...kv.list()], alarm: await storage.getAlarm() };
};

const inAUsedDatabase = (name: string, settings: Env, work: (database: Database, look: () => ReturnType<typeof describe>, asNew: Awaited<ReturnType<typeof describe>>) => Promise<void>) =>
  runInDurableObject(env.DATABASE.getByName(name), async (_, state) => {
    const { storage } = state;
    const look = () => describe(storage);
    const asNew = await look();
    storage.transactionSync(() => {
      storage.sql.exec("PRAGMA defer_foreign_keys = ON");
      for (const [table, rows] of Object.entries(scene({}, "REGISTRATION_OPEN")))
        for (const row of rows) storage.sql.exec(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));
    });
    storage.kv.put("google_keys", { askedAt: 0, keys: [] });
    await storage.setAlarm(Date.now() + TOMORROW);
    await work(new Database(state, settings), look, asNew);
    await storage.deleteAlarm();
  });

test.each<[string, Env, string | null]>([
  ["sin RESET_KEY", { ...OPEN, RESET_KEY: undefined } as Env, KEY],
  ["sin RESET_KEY y sin credencial", { ...OPEN, RESET_KEY: undefined } as Env, null],
  ["con RESET_KEY vacía y credencial vacía", { ...OPEN, RESET_KEY: "" } as Env, ""],
  ["con RESET_KEY sin definir y la palabra undefined", { ...OPEN, RESET_KEY: undefined } as Env, "undefined"],
  ["con otra clave", OPEN, `${KEY.slice(0, -1)}X`],
  ["con la clave cortada", OPEN, KEY.slice(0, -1)],
  ["sin credencial", OPEN, null],
  ["sin TEST_DATA", { ...OPEN, TEST_DATA: undefined } as unknown as Env, KEY],
  ["con TEST_DATA en no", { ...OPEN, TEST_DATA: "no" } as unknown as Env, KEY],
])("%s, la ruta para reiniciar no existe y no borra nada", (situation, settings, credential) =>
  inAUsedDatabase(situation, settings, async (database, look) => {
    const before = await look();
    for (const method of ["GET", "POST"]) {
      const [response, unknown] = [await ask(database, method, "/reset-data", credential), await ask(database, method, "/nada", credential)];
      expect([response.status, await response.text(), [...response.headers]]).toEqual([404, await unknown.text(), [...unknown.headers]]);
    }
    expect(await look()).toEqual(before);
  }),
);

test("con la clave, otro método no existe", () =>
  inAUsedDatabase("otro método", OPEN, async (database, look) => {
    const before = await look();
    expect((await ask(database, "DELETE", "/reset-data")).status).toBe(404);
    expect(await look()).toEqual(before);
  }));

test("mirar dice cuántas filas hay y no borra nada", () =>
  inAUsedDatabase("mirar", OPEN, async (database, look) => {
    const before = await look();
    const counted = await (await ask(database, "GET", "/reset-data")).json();
    expect(counted).toEqual(Object.fromEntries(before.rows.filter(([name]) => name !== "sqlite_sequence").map(([name, rows]) => [name, rows!.length])));
    expect(counted).toMatchObject({ tournaments: 1, athletes: before.rows.find(([name]) => name === "athletes")![1]!.length });
    expect(await look()).toEqual(before);
  }));

test("reiniciar deja la base como recién creada, con un administrador que puede cargarla desde el id 1", () =>
  inAUsedDatabase("reiniciar", OPEN, async (database, look, asNew) => {
    expect(await look()).not.toEqual(asNew);
    const response = await ask(database, "POST", "/reset-data");
    expect(response.status).toBe(200);
    expect(await look()).toEqual(asNew);
    const { access_token } = await response.json<{ access_token: string }>();
    const created = await ask(database, "POST", "/api/v1/clubs", access_token, { name: "Dojang Inventado" });
    expect([created.status, await created.json()]).toEqual([201, expect.objectContaining({ id: 1 })]);
  }));

test("reiniciar termina las pantallas en vivo y olvida lo que mostraban", () =>
  inAUsedDatabase("pantallas", OPEN, async (database) => {
    const watching = await ask(database, "GET", "/api/v1/tournaments/1/live/stream", null);
    expect(watching.status).toBe(200);
    const shown = watching.text();
    await ask(database, "POST", "/reset-data");
    expect(await shown).toContain("event: snapshot");
    expect((await ask(database, "GET", "/api/v1/tournaments/1/live", null)).status).toBe(404);
  }));
