import { randomBytes, scryptSync } from "node:crypto";
import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, test } from "vitest";
import { type Bindings, readBody } from "../judge/bindings";
import { firstDifference } from "../judge/differences";
import { checkExhibition, differenceIgnoringTheDraw, drawsAnExhibition, type DrawnBracket } from "../judge/exhibition";
import { withoutFreeTexts } from "../judge/free_texts";
import type { Game } from "../judge/games";
import { type Message, WatchedStream } from "../judge/live_messages";
import { isExpectedValue, storedValue } from "../judge/passwords";
import { checkExhibitionDraw, checkStart } from "../judge/start";
import { ExpectedTables } from "../judge/tables";
import { claimsOf, tokenOf } from "../judge/tokens";
import { DATABASE_NAME } from "../src/index";

const { GAMES: games, GAMES_TO_PLAY } = env as Bindings;
const names = (await (await games.fetch("http://games/")).json<string[]>()).slice(0, GAMES_TO_PLAY === "all" ? undefined : Number(GAMES_TO_PLAY));
const database = env.DATABASE.getByName(DATABASE_NAME);

async function afterRecordedStart(name: string, spoil: (sql: SqlStorage) => void = () => {}) {
  const game = await (await games.fetch(`http://games/${name}`)).json<Game>();
  const tables = new ExpectedTables(game);
  const areaColumn = tables.columns.categories!.indexOf("area_id");
  for (const step of game.steps) {
    tables.apply(step.before ?? {});
    const areaBefore = new Map([...tables.rows.get("categories")!.values()].filter((row) => row[1] === game.tournament_id).map((row) => [row[0] as number, row[areaColumn] as number | null]));
    tables.apply(step.changes ?? {});
    if (step.operation !== "start_tournament" || step.response.status !== 200) continue;
    return runInDurableObject(database, (_, { storage }) => {
      tables.overwrite(storage);
      expect(tables.firstDifference(storage.sql)).toBeNull();
      spoil(storage.sql);
      try {
        checkStart(game, areaBefore, storage.sql, step.now);
        return "bien";
      } catch (error) {
        return (error as Error).message;
      }
    });
  }
}

test("el juez acepta todos los sorteos grabados", async () => {
  for (const name of names) expect(`${name} ${await afterRecordedStart(name)}`).toBe(`${name} bien`);
});

describe("el juez rechaza un inicio mal hecho", () => {
  const spoiled: Record<string, string> = {
    "un ganador cambiado": "UPDATE matches SET winner_id = athlete_blue_id WHERE status = 'PENDING' AND athlete_blue_id IS NOT NULL",
    "la cola al revés": "UPDATE matches SET queue_position = 1000 - queue_position WHERE queue_position IS NOT NULL",
    "una categoría en otra área": "UPDATE categories SET area_id = (SELECT max(id) FROM areas) + 0 * id WHERE area_id IS NOT NULL",
    "un combate que lleva a otro lado": "UPDATE matches SET next_match_id = NULL",
    "la inspección marcada": "UPDATE matches SET red_inspected = 1",
    "dos combates con el mismo atleta": "UPDATE matches SET athlete_red_id = (SELECT min(athlete_red_id) FROM matches) WHERE round_number = 1",
  };
  for (const [mistake, query] of Object.entries(spoiled))
    test(mistake, async () => {
      expect(await afterRecordedStart(names[0]!, (sql) => sql.exec(query))).not.toBe("bien");
    });
});

const gamesWithExhibitions = (await (await games.fetch("http://games/")).json<string[]>()).filter((name) => name.startsWith("exhibition-"));

async function verdictsOnRecordedExhibitions(name: string, spoil: (sql: SqlStorage) => void = () => {}) {
  const game = await (await games.fetch(`http://games/${name}`)).json<Game>();
  const tables = new ExpectedTables(game);
  const verdicts: string[] = [];
  for (const step of game.steps) {
    tables.apply(step.before ?? {});
    tables.apply(step.changes ?? {});
    if (!drawsAnExhibition(step)) continue;
    const answer = step.response.body as DrawnBracket;
    await runInDurableObject(database, (_, { storage }) => {
      tables.overwrite(storage);
      spoil(storage.sql);
      try {
        checkExhibitionDraw(storage.sql, answer.id, JSON.parse(step.body!).athlete_ids);
        checkExhibition(storage.sql, step, answer);
        verdicts.push("bien");
      } catch (error) {
        verdicts.push((error as Error).message);
      }
    });
  }
  return verdicts;
}

test("el juez acepta todas las exhibiciones grabadas", async () => {
  for (const name of gamesWithExhibitions) expect(new Set(["bien", ...(await verdictsOnRecordedExhibitions(name))])).toEqual(new Set(["bien"]));
});

const SPOILED_GAMES = 5;

describe("el juez rechaza una exhibición mal sorteada", () => {
  const spoiled: Record<string, string> = {
    "dos veces el mismo atleta": "UPDATE matches SET athlete_red_id = (SELECT max(athlete_red_id) FROM matches), athlete_blue_id = (SELECT max(athlete_red_id) FROM matches) WHERE bracket_id = (SELECT max(id) FROM brackets)",
    "un ganador sin pelear": "UPDATE matches SET winner_id = athlete_red_id WHERE status = 'PENDING' AND bracket_id = (SELECT max(id) FROM brackets)",
    "un combate que lleva a sí mismo": "UPDATE matches SET next_match_id = id",
    "otro nombre que el de la respuesta": "UPDATE athletes SET name = 'Otra persona'",
  };
  for (const [mistake, query] of Object.entries(spoiled))
    test(mistake, async () => {
      const verdicts = [];
      for (const name of gamesWithExhibitions.slice(0, SPOILED_GAMES)) verdicts.push(...(await verdictsOnRecordedExhibitions(name, (sql) => sql.exec(query))));
      expect(verdicts.length).toBeGreaterThan(0);
      expect(verdicts).not.toContain("bien");
    });

  const side = { id: 1, athlete_red_id: 1, athlete_blue_id: 2, winner_id: null, athlete_red_name: "Ana", athlete_blue_name: "Luz", winner_name: null };
  const difference = (received: object) => differenceIgnoringTheDraw({ id: 1, name: "Gala", matches: [side] }, { id: 1, name: "Gala", matches: [side], ...received });

  test("acepta los lados al revés", () => expect(difference({ matches: [{ ...side, athlete_red_id: 2, athlete_blue_id: 1, athlete_red_name: "Luz", athlete_blue_name: "Ana" }] })).toBeNull());
  test("rechaza otro nombre de la llave", () => expect(difference({ name: "Otra" })).not.toBeNull());
  test("rechaza un lado vacío", () => expect(difference({ matches: [{ ...side, athlete_blue_id: null }] })).not.toBeNull());
  test("rechaza que falte un combate", () => expect(difference({ matches: [] })).not.toBeNull());
});

test("el juez compara lo que guarda la bitácora como JSON, sin mirar espacios ni orden", async () => {
  const columns = ["id", "match_id", "corrected_by", "corrected_at", "previous"];
  const table = (previous: string) => new ExpectedTables({ seed: 0, tournament_id: 1, tables: { match_corrections: { columns, rows: [[1, 1, "admin", "2026-11-15 14:00:00.000000", previous]] } }, steps: [] });
  const verdict = await runInDurableObject(database, (_, { storage }) => {
    storage.transactionSync(() => {
      storage.sql.exec("PRAGMA defer_foreign_keys = ON");
      storage.sql.exec("DELETE FROM match_corrections");
      storage.sql.exec("INSERT OR IGNORE INTO brackets (id, size, generated_at) VALUES (999, 2, '2026-11-15 14:00:00.000000')");
      storage.sql.exec("INSERT OR IGNORE INTO matches (id, bracket_id, round_number, slot, status) VALUES (1, 999, 1, 0, 'PENDING')");
      storage.sql.exec("INSERT INTO match_corrections VALUES (1, 1, 'admin', '2026-11-15 14:00:00.000000', ?)", '{"winner_id":1,"status":"finished"}');
    });
    return { same: table('{"status": "finished", "winner_id": 1}').firstDifference(storage.sql), other: table('{"status": "finished", "winner_id": 2}').firstDifference(storage.sql) };
  });
  expect(verdict).toEqual({ same: null, other: expect.stringContaining("previous") });
});

describe("el juez mira cómo se guarda una contraseña", () => {
  const PASSWORD = "clave-inventada";
  const hash = (password: string, salt: Buffer, cost = 32768) => scryptSync(password, salt, 32, { N: cost, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }).toString("base64");
  const stored = (password: string, salt = randomBytes(16), cost = 32768) => ["scrypt", cost, 8, 3, salt.toString("base64"), hash(password, salt, cost)].join("$");
  const isAccepted = (password: string, received: string) => isExpectedValue(`clave:${password}`, received);

  test("acepta la forma de las reglas", () => expect(isAccepted(PASSWORD, stored(PASSWORD))).toBe(true));
  test("acepta la que él mismo cargó", () => expect(isAccepted(PASSWORD, storedValue(`clave:${PASSWORD}`) as string)).toBe(true));
  test("rechaza otra contraseña", () => expect(isAccepted("clave-distinta", stored(PASSWORD))).toBe(false));
  test("rechaza un cálculo más débil", () => expect(isAccepted(PASSWORD, stored(PASSWORD, randomBytes(16), 16384))).toBe(false));
  test("rechaza la contraseña sin calcular", () => expect(isAccepted(PASSWORD, PASSWORD)).toBe(false));
  test("rechaza una sal repetida en otra contraseña", () => {
    const salt = randomBytes(16);
    expect(isAccepted(PASSWORD, stored(PASSWORD, salt))).toBe(true);
    expect(isAccepted("clave-distinta", stored("clave-distinta", salt))).toBe(false);
  });
});

test("el juez lee el token de quien inicia sesión y rechaza uno con otra firma", async () => {
  const secretKey = (env as Bindings).SECRET_KEY;
  const now = "2026-11-15T14:00:00.500Z";
  expect(await claimsOf(await tokenOf("table", now, secretKey), now, secretKey)).toEqual({ sub: "table", team: true, starts: 0, lasts: 28800 });
  expect(await claimsOf(await tokenOf("admin", now, secretKey), now, secretKey)).toEqual({ sub: "admin", team: null, starts: 0, lasts: 28800 });
  await expect(claimsOf(await tokenOf("foreign_signature", now, secretKey), now, secretKey)).rejects.toThrow();
});

describe("el juez acepta una respuesta sin cuerpo solo en un 204, un 304 o un 307", () => {
  test("acepta un 204 vacío", () => expect(readBody(204, "")).toBeNull());
  test("acepta un 304 vacío", () => expect(readBody(304, "")).toBeNull());
  test("acepta un 307 vacío", () => expect(readBody(307, "")).toBeNull());
  test("rechaza un 200 vacío", () => expect(() => readBody(200, "")).toThrow());
  test("rechaza un 201 vacío", () => expect(() => readBody(201, "")).toThrow());
});

describe("el juez deja libre la explicación de una fecha mal escrita, y nada más", () => {
  const recorded = { type: "date_parsing", loc: ["body", "date"], msg: "Tiene que ser una fecha AAAA-MM-DD", input: "0000-01-01", ctx: { error: "year 0 is out of range" } };
  const difference = (received: object, expected: object = recorded) => firstDifference(withoutFreeTexts({ detail: [expected] }), withoutFreeTexts({ detail: [received] }));

  test("acepta otra explicación", () => expect(difference({ ...recorded, ctx: { error: "el año 0 no existe" } })).toBeNull());
  test("rechaza que falte", () => expect(difference({ ...recorded, ctx: undefined })).not.toBeNull());
  test("rechaza que no sea un texto", () => expect(difference({ ...recorded, ctx: { error: {} } })).not.toBeNull());
  test("rechaza una clave de más", () => expect(difference({ ...recorded, ctx: { error: "", year: 0 } })).not.toBeNull());
  test("rechaza otro tipo", () => expect(difference({ ...recorded, type: "datetime_parsing" })).not.toBeNull());
  test("rechaza otro campo", () => expect(difference({ ...recorded, loc: ["body", "name"] })).not.toBeNull());
  test("compara entero cualquier otro error", () => expect(difference({ ...recorded, type: "enum" }, { ...recorded, type: "enum", ctx: { error: "otro" } })).not.toBeNull());
  test("mira también el segundo error", () => expect(firstDifference(withoutFreeTexts({ detail: [recorded, recorded] }), withoutFreeTexts({ detail: [recorded, { ...recorded, input: "otra" }] }))).not.toBeNull());
});

describe("el juez compara lo que llega por un stream abierto", () => {
  const SENT = 'retry: 3000\n\nevent: area\ndata: {"id":1,"next_matches":[]}\n\n';
  const EXPECTED: Message[] = ["retry: 3000", { event: "area", data: { id: 1, next_matches: [] } }];
  const verdict = async (body: BodyInit, expected = EXPECTED) => {
    const stream = new WatchedStream();
    stream.open(new Response(body));
    try {
      await stream.check(expected);
      await stream.stop();
      return "bien";
    } catch (error) {
      return (error as Error).message;
    }
  };
  const broken = () => new ReadableStream({ pull: (controller) => controller.error(new Error("corte")) });

  test("acepta lo mismo", async () => expect(await verdict(SENT)).toBe("bien"));
  test("rechaza que falte un mensaje", async () => expect(await verdict("retry: 3000\n\n")).not.toBe("bien"));
  test("rechaza un mensaje sin su línea vacía", async () => expect(await verdict(SENT.slice(0, -1))).not.toBe("bien"));
  test("rechaza un mensaje de más", async () => expect(await verdict(`${SENT}: ping\n\n`)).toContain("de más"));
  test("rechaza otro nombre", async () => expect(await verdict(SENT.replace("event: area", "event: snapshot"))).not.toBe("bien"));
  test("rechaza otro dato", async () => expect(await verdict(SENT.replace(":1", ":2"))).not.toBe("bien"));
  test("rechaza un campo de más", async () => expect(await verdict(SENT.replace(":1", ':1,"ci":null'))).not.toBe("bien"));
  test("rechaza un stream que se corta", async () => expect(await verdict(broken())).toContain("se cortó"));
});
