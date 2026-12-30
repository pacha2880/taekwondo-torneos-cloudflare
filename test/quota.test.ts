import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { sentBy } from "../judge/bindings";
import { athlete, category, forfeit, loadRound, podiums, ranking, registration, type Request as Sent, type Row, scene, seeBracket, start, undo } from "../cases/scene";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";

const SPARRING_SIZES = Array.from({ length: 8 }, () => [2, 3, 5, 8, 12]).flat();
const POOMSAE_SIZES = [10, 10, 10];
const FESTIVAL_SIZES = [10, 10, 10];
const CLUBS = 20;
const AREAS = 6;
const MATCHES_PER_FORFEIT = 10;
const MATCHES_PER_UNDONE_FORFEIT = 20;

type Usage = { requests: number; read: number; written: number };
type Cursor = { rowsRead: number; rowsWritten: number };

const numbered = <Item>(count: number, build: (id: number) => Item) => Array.from({ length: count }, (_, index) => build(index + 1));

function tournamentOfThreeHundred() {
  const sizes = [...SPARRING_SIZES, ...POOMSAE_SIZES, ...FESTIVAL_SIZES];
  const categories = sizes.map((_, index) => {
    if (index < SPARRING_SIZES.length) return category(index + 1);
    return category(index + 1, index < SPARRING_SIZES.length + POOMSAE_SIZES.length ? { discipline: "POOMSAE" } : { age_division_id: 1, grade_group_id: null });
  });
  const categoryOf = sizes.flatMap((size, index) => Array<number>(size).fill(index + 1));
  return {
    ...scene({}, "REGISTRATION_OPEN"),
    clubs: numbered(CLUBS, (id) => ({ id, name: `Club ${id}` })),
    areas: numbered(AREAS, (id) => ({ id, tournament_id: 1, name: `Área ${id}`, color: "#000000" })),
    categories,
    athletes: categoryOf.map((_, index) => athlete(index + 1, (index % CLUBS) + 1)),
    registrations: categoryOf.map((category_id, index) => registration(index + 1, { category_id, weigh_in_status: category_id <= SPARRING_SIZES.length ? "CLEARED" : "NOT_REQUIRED" })),
  };
}

function recordingCursors(storage: DurableObjectStorage, cursors: Cursor[]) {
  const sql = {
    exec: (query: string, ...values: SqlStorageValue[]) => {
      const cursor = storage.sql.exec(query, ...values);
      cursors.push(cursor);
      return cursor;
    },
  };
  return { sql, transactionSync: <Result>(work: () => Result) => storage.transactionSync(work) } as DurableObjectStorage;
}

function insert(sql: SqlStorage, table: string, row: Row) {
  return sql.exec(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row)).rowsWritten;
}

async function measureDay(storage: DurableObjectStorage) {
  const { sql } = storage;
  const cursors: Cursor[] = [];
  const api = createApi(recordingCursors(storage, cursors), env);
  const usage: Record<string, Usage> = {};
  const send = async ({ operation, method, path, who, body }: Sent) => {
    cursors.length = 0;
    const headers = new Headers(body === undefined ? {} : { "Content-Type": "application/json" });
    const credentials = await sentBy(who, new Date().toISOString());
    if (credentials) headers.set("Authorization", credentials);
    const response = await api.request(path, { method, headers, body });
    expect(response.ok, `${operation}: ${await response.clone().text()}`).toBe(true);
    const total = (usage[operation] ??= { requests: 0, read: 0, written: 0 });
    total.requests++;
    for (const { rowsRead, rowsWritten } of cursors) {
      total.read += rowsRead;
      total.written += rowsWritten;
    }
  };

  let writtenBeforeTheDay = 0;
  storage.transactionSync(() => {
    for (const [table, rows] of Object.entries(tournamentOfThreeHundred())) for (const row of rows) writtenBeforeTheDay += insert(sql, table, row);
  });

  await send(start());
  const nextMatch = () =>
    sql
      .exec<{ id: number; athlete_red_id: number }>("SELECT id, athlete_red_id FROM matches WHERE status = 'PENDING' AND athlete_red_id IS NOT NULL AND athlete_blue_id IS NOT NULL ORDER BY queue_position, area_id LIMIT 1")
      .toArray()[0];
  let resolved = 0;
  for (let match = nextMatch(); match; match = nextMatch()) {
    resolved++;
    if (resolved % MATCHES_PER_UNDONE_FORFEIT === 0) {
      await send(forfeit(match.id, match.athlete_red_id));
      await send(undo(match.id));
    }
    if (resolved % MATCHES_PER_FORFEIT === 0) await send(forfeit(match.id, match.athlete_red_id));
    else for (const [round, red, blue] of [[1, 5, 3], [2, 3, 5], [3, 5, 3]]) await send(loadRound(match.id, round, red, blue));
  }

  const poomsaeEntries = sql.exec<{ id: number }>("SELECT registrations.id FROM registrations JOIN categories ON categories.id = category_id WHERE discipline = 'POOMSAE'").toArray();
  for (const { id } of poomsaeEntries) insert(sql, "poomsae_scores", { registration_id: id, score: 6 + id / 100, recorded_by: "table", recorded_at: "2026-11-15 15:00:00.000000" });

  for (const [index, size] of SPARRING_SIZES.entries()) for (let viewer = 0; viewer < size; viewer++) await send(seeBracket(index + 1));
  const viewResults = async () => {
    await send(podiums());
    await send(ranking());
  };
  await viewResults();
  const calculated = { list_tournament_podiums: usage.list_tournament_podiums, get_tournament_ranking: usage.get_tournament_ranking };
  delete usage.list_tournament_podiums;
  delete usage.get_tournament_ranking;
  await viewResults();

  const bytes = sql.databaseSize;
  const correctedScore = sql.exec("UPDATE poomsae_scores SET score = 5 WHERE registration_id = ?", poomsaeEntries[0]!.id);

  const waking = sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'calculated_results'");
  waking.toArray();
  return { usage, calculated, resolved, writtenBeforeTheDay, writtenByCorrectedScore: correctedScore.rowsWritten, readOnWaking: waking.rowsRead, bytes };
}

test("un torneo de 300 inscritos gasta lo que dice QUOTA.md", async () => {
  const day = await runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), (_, { storage }) => measureDay(storage));

  expect(day, "si el gasto cambió, actualiza también QUOTA.md").toEqual({
    usage: {
      start_tournament: { requests: 1, read: 9686, written: 2249 },
      create_round_score: { requests: 540, read: 17164, written: 1943 },
      forfeit_match: { requests: 30, read: 1077, written: 55 },
      undo_forfeit: { requests: 10, read: 240, written: 18 },
      get_bracket: { requests: 240, read: 29190, written: 0 },
      list_tournament_podiums: { requests: 1, read: 2, written: 0 },
      get_tournament_ranking: { requests: 1, read: 2, written: 0 },
    },
    calculated: {
      list_tournament_podiums: { requests: 1, read: 1730, written: 1 },
      get_tournament_ranking: { requests: 1, read: 1973, written: 1 },
    },
    resolved: 200,
    writtenBeforeTheDay: 2644,
    writtenByCorrectedScore: 3,
    readOnWaking: 57,
    bytes: 274432,
  });
});
