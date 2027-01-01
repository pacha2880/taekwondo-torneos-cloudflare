import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { callMatch, correctMatch, deliverAward, inspectMatch, listAwards, recordScore, seeAthleteMatches, seeClubMatches, seeLive, watchLive } from "../cases/requests";
import { sentBy } from "../judge/bindings";
import { standInForGoogle } from "../judge/google_keys";
import { athlete, bracket, category, forfeit, loadRound, podiums, ranking, registration, type Request as Sent, type Row, scene, seeBracket, start, tournament, undo, withClubInEachRegistration } from "../cases/scene";
import { createApi } from "../src/api";
import { scheduleIfForgotten } from "../src/closing_rounds";
import { DATABASE_NAME } from "../src/index";

standInForGoogle();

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
  return { sql, kv: storage.kv, transactionSync: <Result>(work: () => Result) => storage.transactionSync(work) } as DurableObjectStorage;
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
    for (const [table, rows] of Object.entries(withClubInEachRegistration(tournamentOfThreeHundred()))) for (const row of rows) writtenBeforeTheDay += insert(sql, table, row);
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
  cursors.length = 0;
  await scheduleIfForgotten(Object.assign(recordingCursors(storage, cursors), { getAlarm: async () => null, setAlarm: async () => {} }));
  const readOnWaking = cursors.reduce((total, { rowsRead }) => total + rowsRead, waking.rowsRead);
  return { usage, calculated, resolved, writtenBeforeTheDay, writtenByCorrectedScore: correctedScore.rowsWritten, readOnWaking, bytes };
}

test("un torneo de 300 inscritos gasta lo que dice QUOTA.md", async () => {
  const day = await runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), (_, { storage }) => measureDay(storage));

  expect(day, "si el gasto cambió, actualiza también QUOTA.md").toEqual({
    usage: {
      start_tournament: { requests: 1, read: 9446, written: 2249 },
      create_round_score: { requests: 540, read: 17164, written: 1943 },
      forfeit_match: { requests: 30, read: 1077, written: 55 },
      undo_forfeit: { requests: 10, read: 240, written: 18 },
      get_bracket: { requests: 240, read: 29190, written: 0 },
      list_tournament_podiums: { requests: 1, read: 2, written: 0 },
      get_tournament_ranking: { requests: 1, read: 2, written: 0 },
    },
    calculated: {
      list_tournament_podiums: { requests: 1, read: 1609, written: 1 },
      get_tournament_ranking: { requests: 1, read: 1814, written: 1 },
    },
    resolved: 200,
    writtenBeforeTheDay: 2644,
    writtenByCorrectedScore: 3,
    readOnWaking: 58,
    bytes: 278528,
  });
});

const SAVED_TOURNAMENTS = 10;
const GRADE_GROUPS = 3;
const AGE_DIVISIONS = 6;
const CATEGORIES = 242;
const BRACKETS = 60;

function tenTournaments() {
  const inEachTournament = (count: number, build: (id: number, tournament_id: number, position: number) => Row) =>
    numbered(SAVED_TOURNAMENTS * count, (id) => build(id, Math.ceil(id / count), (id - 1) % count));
  return {
    tournaments: numbered(SAVED_TOURNAMENTS, (id) => tournament(id, "IN_PROGRESS")),
    grade_groups: inEachTournament(GRADE_GROUPS, (id, tournament_id, position) => ({ id, tournament_id, position, name: `Grupo ${id}`, from_grade: "KUP_10" })),
    age_divisions: inEachTournament(AGE_DIVISIONS, (id, tournament_id, position) => ({ id, tournament_id, position, name: `División ${id}`, from_age: position * 10 })),
    categories: inEachTournament(CATEGORIES, (id, tournament_id, position) => {
      const division = position % AGE_DIVISIONS;
      const grade_group_id = division === 0 ? null : (tournament_id - 1) * GRADE_GROUPS + (position % GRADE_GROUPS) + 1;
      return category(id, { tournament_id, grade_group_id, age_division_id: (tournament_id - 1) * AGE_DIVISIONS + division + 1 });
    }),
    brackets: numbered(BRACKETS, (id) => bracket(2, { id, category_id: id })),
  };
}

test("ver las 242 categorías de un torneo lee lo que dice QUOTA.md", async () => {
  const seen = await runInDurableObject(env.DATABASE.getByName("ver las categorías"), async (_, { storage }) => {
    storage.transactionSync(() => {
      for (const [table, rows] of Object.entries(tenTournaments())) for (const row of rows) insert(storage.sql, table, row);
    });
    const cursors: Cursor[] = [];
    const response = await createApi(recordingCursors(storage, cursors), env).request("/api/v1/categories?tournament_id=1");
    return { shown: (await response.json<unknown[]>()).length, read: cursors.reduce((total, { rowsRead }) => total + rowsRead, 0) };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ shown: CATEGORIES, read: 335 });
});

const SAVED_ATHLETES = 300;

test.each([
  { query: "", shown: SAVED_ATHLETES, read: 360 },
  { query: "?q=atleta", shown: SAVED_ATHLETES, read: 360 },
  { query: "?q=nadie", shown: 0, read: 301 },
])("ver los atletas$query lee lo que dice QUOTA.md", async ({ query, ...expected }) => {
  const seen = await runInDurableObject(env.DATABASE.getByName(`ver los atletas${query}`), async (_, { storage }) => {
    storage.transactionSync(() => {
      for (const id of numbered(CLUBS, (id) => id)) insert(storage.sql, "clubs", { id, name: `Club ${id}` });
      for (const id of numbered(SAVED_ATHLETES, (id) => id)) insert(storage.sql, "athletes", athlete(id, (id % CLUBS) + 1));
    });
    const cursors: Cursor[] = [];
    const headers = { Authorization: (await sentBy("admin", new Date().toISOString()))! };
    const response = await createApi(recordingCursors(storage, cursors), env).request(`/api/v1/athletes${query}`, { headers });
    return { shown: (await response.json<unknown[]>()).length, read: cursors.reduce((total, { rowsRead }) => total + rowsRead, 0) };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual(expected);
});

test("ver dónde encaja un atleta, y una categoría, leen lo que dice QUOTA.md", async () => {
  const seen = await runInDurableObject(env.DATABASE.getByName("dónde encaja"), async (_, { storage }) => {
    const cursors: Cursor[] = [];
    const api = createApi(recordingCursors(storage, cursors), env);
    const headers = { Authorization: (await sentBy("admin", new Date().toISOString()))!, "Content-Type": "application/json" };
    const ask = async (path: string, body?: object) => {
      cursors.length = 0;
      const response = await api.request(`/api/v1${path}`, { method: body ? "POST" : "GET", headers, body: body && JSON.stringify(body) });
      expect(response.ok).toBe(true);
      return { body: await response.json(), read: cursors.reduce((total, { rowsRead }) => total + rowsRead, 0) };
    };
    for (const id of numbered(SAVED_TOURNAMENTS, (id) => id)) await ask("/tournaments", { name: `Copa ${id}`, date: "2026-11-15", location: "Coliseo" });
    insert(storage.sql, "clubs", { id: 1, name: "Club 1" });
    insert(storage.sql, "athletes", athlete(1, 1));
    const fits = await ask("/athletes/1/eligible-categories?tournament_id=1");
    return { fits: (fits.body as unknown[]).length, readToFit: fits.read, readOneCategory: (await ask("/categories/1")).read };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ fits: 2, readToFit: 288, readOneCategory: 6 });
});

test("crear y editar un atleta leen lo que dice QUOTA.md", async () => {
  const seen = await runInDurableObject(env.DATABASE.getByName("crear y editar un atleta"), async (_, { storage }) => {
    const cursors: Cursor[] = [];
    const api = createApi(recordingCursors(storage, cursors), env);
    const headers = { Authorization: (await sentBy("admin", new Date().toISOString()))!, "Content-Type": "application/json" };
    const readBy = async (method: string, path: string, body: object) => {
      cursors.length = 0;
      const response = await api.request(`/api/v1${path}`, { method, headers, body: JSON.stringify(body) });
      expect(response.ok, await response.clone().text()).toBe(true);
      return cursors.reduce((total, { rowsRead }) => total + rowsRead, 0);
    };
    for (const id of numbered(SAVED_TOURNAMENTS, (id) => id)) await readBy("POST", "/tournaments", { name: `Copa ${id}`, date: "2026-11-15", location: "Coliseo" });
    storage.transactionSync(() => {
      for (const id of numbered(CLUBS, (id) => id)) insert(storage.sql, "clubs", { id, name: `Club ${id}` });
      for (const id of numbered(SAVED_ATHLETES, (id) => id)) insert(storage.sql, "athletes", athlete(id, (id % CLUBS) + 1));
      storage.sql.exec("UPDATE tournaments SET status = 'REGISTRATION_OPEN' WHERE id = 1");
      storage.sql.exec("INSERT INTO registrations (athlete_id, category_id) SELECT 1, id FROM categories WHERE tournament_id = 1 AND gender = 'MALE' AND min_age = 12 AND min_weight = 37.1 AND max_weight = 41 LIMIT 1");
    });
    const edit = (body: object) => readBy("PATCH", "/athletes/1?confirm_withdrawal=true", body);
    return {
      created: await readBy("POST", "/athletes", { name: "Ana", has_no_ci: true, birth_date: "2012-01-01", gender: "female", grade: "kup_5", weight_kg: 40, club_id: 1 }),
      renamed: await edit({ name: "Otro" }),
      stillFits: await edit({ weight_kg: 39 }),
      moved: await edit({ weight_kg: 44 }),
    };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ created: 316, renamed: 309, stillFits: 589, moved: 596 });
});

const TOURNAMENTS_WITH_REGISTRATIONS = 9;
const CATEGORIES_WITH_REGISTRATIONS = 60;

function registrationsOfNineTournaments() {
  const { tournaments, grade_groups, age_divisions, categories } = tenTournaments();
  const registrations = numbered(TOURNAMENTS_WITH_REGISTRATIONS * SAVED_ATHLETES, (id) => {
    const tournamentsBefore = Math.floor((id - 1) / SAVED_ATHLETES);
    return registration(id, { athlete_id: ((id - 1) % SAVED_ATHLETES) + 1, category_id: tournamentsBefore * CATEGORIES + ((id - 1) % CATEGORIES_WITH_REGISTRATIONS) + 1 });
  });
  return {
    clubs: numbered(CLUBS, (id) => ({ id, name: `Club ${id}` })),
    athletes: numbered(SAVED_ATHLETES, (id) => athlete(id, (id % CLUBS) + 1)),
    tournaments: tournaments.slice(0, TOURNAMENTS_WITH_REGISTRATIONS),
    grade_groups: grade_groups.slice(0, TOURNAMENTS_WITH_REGISTRATIONS * GRADE_GROUPS),
    age_divisions: age_divisions.slice(0, TOURNAMENTS_WITH_REGISTRATIONS * AGE_DIVISIONS),
    categories: categories.slice(0, TOURNAMENTS_WITH_REGISTRATIONS * CATEGORIES),
    registrations,
  };
}

test("ver las inscripciones lee lo que dice QUOTA.md", async () => {
  const seen = await runInDurableObject(env.DATABASE.getByName("ver las inscripciones"), async (_, { storage }) => {
    storage.transactionSync(() => {
      for (const [table, rows] of Object.entries(withClubInEachRegistration(registrationsOfNineTournaments()))) for (const row of rows) insert(storage.sql, table, row);
    });
    const cursors: Cursor[] = [];
    const api = createApi(recordingCursors(storage, cursors), env);
    const headers = { Authorization: (await sentBy("admin", new Date().toISOString()))! };
    const ask = async (query: string) => {
      cursors.length = 0;
      const response = await api.request(`/api/v1/registrations${query}`, { headers });
      return { shown: (await response.json<unknown[]>()).length, read: cursors.reduce((total, { rowsRead }) => total + rowsRead, 0) };
    };
    return { ofTournament: await ask("?tournament_id=1"), ofCategory: await ask("?category_id=1"), all: await ask("") };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ ofTournament: { shown: 300, read: 1112 }, ofCategory: { shown: 5, read: 22 }, all: { shown: 2700, read: 9485 } });
});

test("ver la cola de un área sin empezar lee lo que dice QUOTA.md", async () => {
  const seen = await runInDurableObject(env.DATABASE.getByName("ver la cola"), async (_, { storage }) => {
    storage.transactionSync(() => {
      for (const [table, rows] of Object.entries(withClubInEachRegistration(tournamentOfThreeHundred()))) for (const row of rows) insert(storage.sql, table, row);
    });
    const cursors: Cursor[] = [];
    const api = createApi(recordingCursors(storage, cursors), env);
    const headers = { Authorization: (await sentBy("admin", new Date().toISOString()))! };
    expect((await api.request("/api/v1/tournaments/1/start", { method: "POST", headers })).ok).toBe(true);
    cursors.length = 0;
    const response = await api.request("/api/v1/areas/1/queue");
    return { shown: (await response.json<unknown[]>()).length, read: cursors.reduce((total, { rowsRead }) => total + rowsRead, 0) };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ shown: 34, read: 263 });
});

const ROUNDS_IN_OTHER_TOURNAMENTS = 3;

function copyStartedTournament(sql: SqlStorage, copy: number) {
  sql.exec("INSERT INTO tournaments (id, name, date, location, status) SELECT ?, name, date, location, status FROM tournaments WHERE id = 1", copy);
  sql.exec(
    "INSERT INTO categories (id, tournament_id, discipline, gender, age_label, min_age, max_age, weight_label, rounds_to_win, grade_group_id, age_division_id) SELECT id + 1000 * ?1, ?1, discipline, gender, age_label, min_age, max_age, weight_label, rounds_to_win, grade_group_id, age_division_id FROM categories WHERE tournament_id = 1",
    copy,
  );
  sql.exec("INSERT INTO brackets (id, category_id, tournament_id, size, generated_at) SELECT id + 1000 * ?1, category_id + 1000 * ?1, ?1, size, generated_at FROM brackets WHERE tournament_id = 1", copy);
  sql.exec("INSERT INTO matches (id, bracket_id, round_number, slot, athlete_red_id, athlete_blue_id, status) SELECT id + 1000 * ?1, bracket_id + 1000 * ?1, round_number, slot, athlete_red_id, athlete_blue_id, status FROM matches WHERE bracket_id < 1000", copy);
  for (const round of numbered(ROUNDS_IN_OTHER_TOURNAMENTS, (id) => id))
    sql.exec("INSERT INTO round_scores (match_id, round_number, red_points, blue_points, recorded_by) SELECT id, ?, 1, 0, 'table' FROM matches WHERE bracket_id / 1000 = ?", round, copy);
}

type Ask = (request: Sent) => Promise<{ response: Response; read: number }>;

async function withTenStartedTournaments<Result>(name: string, work: (ask: Ask, storage: DurableObjectStorage) => Promise<Result>) {
  return runInDurableObject(env.DATABASE.getByName(name), async (_, { storage }) => {
    storage.transactionSync(() => {
      for (const [table, rows] of Object.entries(withClubInEachRegistration(tournamentOfThreeHundred()))) for (const row of rows) insert(storage.sql, table, row);
    });
    const cursors: Cursor[] = [];
    const api = createApi(recordingCursors(storage, cursors), env);
    const ask = async ({ method, path, who, body }: Sent) => {
      cursors.length = 0;
      const credentials = await sentBy(who, new Date().toISOString());
      const response = await api.request(path, { method, body, headers: { "Content-Type": "application/json", ...(credentials && { Authorization: credentials }) } });
      expect(response.ok, path).toBe(true);
      return { response, read: cursors.reduce((total, { rowsRead }) => total + rowsRead, 0) };
    };
    await ask(start());
    storage.transactionSync(() => {
      for (let copy = 2; copy <= SAVED_TOURNAMENTS; copy++) copyStartedTournament(storage.sql, copy);
    });
    return work(ask, storage);
  });
}

async function watchTheBoard(ask: Ask) {
  const reader = (await ask(watchLive())).response.body!.getReader();
  const readEverything = (async () => {
    while (!(await reader.read()).done);
  })();
  return async () => {
    await reader.cancel();
    await readEverything;
  };
}

test("la foto de la pantalla en vivo lee lo que dice QUOTA.md, y nada si ya está en memoria", async () => {
  const seen = await withTenStartedTournaments("la foto", async (ask) => {
    const look = async () => {
      const { response, read } = await ask(seeLive());
      const { areas } = await response.json<{ areas: { next_matches: unknown[] }[] }>();
      return { shown: areas.flatMap(({ next_matches }) => next_matches).length, read };
    };
    return { first: await look(), second: await look(), matchesOfOneAthlete: (await ask(seeAthleteMatches())).read, matchesOfOneClub: (await ask(seeClubMatches())).read };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ first: { shown: 200, read: 2153 }, second: { shown: 200, read: 0 }, matchesOfOneAthlete: 1, matchesOfOneClub: 1 });
});

const READY_TO_CALL = "SELECT id FROM matches WHERE bracket_id < 1000 AND status = 'PENDING' AND athlete_red_id IS NOT NULL AND athlete_blue_id IS NOT NULL ORDER BY queue_position, area_id LIMIT 1";

test("con alguien mirando, un día de combates lee lo que dice QUOTA.md", async () => {
  const seen = await withTenStartedTournaments("con alguien mirando", async (ask, storage) => {
    const stopWatching = await watchTheBoard(ask);
    const usage: Record<string, { requests: number; read: number; most: number }> = {};
    const measure = async (request: Sent) => {
      const { read } = await ask(request);
      const total = (usage[request.operation] ??= { requests: 0, read: 0, most: 0 });
      Object.assign(total, { requests: total.requests + 1, read: total.read + read, most: Math.max(total.most, read) });
    };
    const nextMatch = () => storage.sql.exec<{ id: number }>(READY_TO_CALL).toArray()[0];
    for (let match = nextMatch(); match; match = nextMatch()) {
      await measure(callMatch(match.id));
      await measure(inspectMatch({ red_inspected: true }, "admin", match.id));
      await measure(inspectMatch({ blue_inspected: true }, "admin", match.id));
      for (const [round, red, blue] of [[1, 5, 3], [2, 3, 5], [3, 5, 3]]) {
        await measure(loadRound(match.id, round, red, blue));
        await ask(podiums());
      }
    }
    const atTheEnd = (await ask(seeLive())).read;
    storage.sql.exec("UPDATE clubs SET name = name WHERE id = 1");
    const afterAnotherChange = (await ask(seeLive())).read;
    await stopWatching();
    return { usage, atTheEnd, afterAnotherChange };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({
    usage: {
      call_match_to_inspection: { requests: 200, read: 22104, most: 204 },
      set_match_inspection: { requests: 400, read: 43008, most: 201 },
      create_round_score: { requests: 600, read: 79288, most: 244 },
    },
    atTheEnd: 0,
    afterAnotherChange: 4072,
  });
});

const CATEGORY_OF_TWELVE = SPARRING_SIZES.indexOf(12) + 1;

test("con alguien mirando, cargar los puntajes de una categoría de 10 lee lo que dice QUOTA.md, y la pantalla nada", async () => {
  const seen = await withTenStartedTournaments("cargar puntajes", async (ask, storage) => {
    const stopWatching = await watchTheBoard(ask);
    const competitors = storage.sql.exec<{ id: number }>("SELECT id FROM registrations WHERE category_id = ? ORDER BY id", SPARRING_SIZES.length + 1).toArray();
    const reads: number[] = [];
    let readByTheBoard = 0;
    for (const [index, { id }] of competitors.entries()) {
      reads.push((await ask(recordScore({ score: 6 + index / 10 }, "table", id))).read);
      readByTheBoard += (await ask(seeLive())).read;
    }
    await stopWatching();
    return { first: reads[0], last: reads.at(-1), recorded: reads.length, readByTheBoard };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ first: 31, last: 41, recorded: 10, readByTheBoard: 0 });
});

test("con alguien mirando, corregir un combate de una llave de 12 lee lo que dice QUOTA.md", async () => {
  const read = await withTenStartedTournaments("corregir un combate", async (ask, storage) => {
    const stopWatching = await watchTheBoard(ask);
    const { id } = storage.sql
      .exec<{ id: number }>(
        `SELECT matches.id FROM matches JOIN brackets ON brackets.id = bracket_id
        WHERE category_id = ? AND status = 'PENDING' AND athlete_red_id IS NOT NULL AND athlete_blue_id IS NOT NULL AND next_match_id IS NOT NULL LIMIT 1`,
        CATEGORY_OF_TWELVE,
      )
      .one();
    for (const round of [1, 2]) await ask(loadRound(id, round, 5, 3));
    const corrected = await ask(correctMatch({ round_scores: [{ red_points: 3, blue_points: 5 }, { red_points: 5, blue_points: 3 }, { red_points: 3, blue_points: 5 }] }, id));
    await stopWatching();
    return corrected.read;
  });

  expect(read, "si el gasto cambió, actualiza también QUOTA.md").toBe(204);
});

test("ver la premiación de un torneo lee lo que dice QUOTA.md", async () => {
  const seen = await withTenStartedTournaments("ver la premiación", async (ask) => {
    const { response, read } = await ask(listAwards(1, "admin"));
    return { shown: (await response.json<unknown[]>()).length, read };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ shown: 300, read: 2120 });
});

test("con alguien mirando, entregar un premio en una llave de 12 lee lo que dice QUOTA.md, y la pantalla nada", async () => {
  const seen = await withTenStartedTournaments("entregar un premio", async (ask, storage) => {
    const stopWatching = await watchTheBoard(ask);
    const { id, loser } = storage.sql
      .exec<{ id: number; loser: number }>(
        `SELECT matches.id, registrations.id AS loser FROM matches
        JOIN brackets ON brackets.id = bracket_id
        JOIN registrations ON athlete_id = athlete_blue_id AND registrations.category_id = brackets.category_id
        WHERE brackets.category_id = ? AND status = 'PENDING' AND athlete_red_id IS NOT NULL LIMIT 1`,
        CATEGORY_OF_TWELVE,
      )
      .one();
    for (const round of [1, 2]) await ask(loadRound(id, round, 5, 3));
    await ask(seeLive());
    const delivery = (await ask(deliverAward(loser, "admin"))).read;
    const board = (await ask(seeLive())).read;
    await stopWatching();
    return { delivery, board };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ delivery: 146, board: 0 });
});

test("una familia con dos inscripciones lee lo que dice QUOTA.md, con el torneo o sin él", async () => {
  const seen = await runInDurableObject(env.DATABASE.getByName("las inscripciones de una familia"), async (_, { storage }) => {
    storage.transactionSync(() => {
      for (const [table, rows] of Object.entries(withClubInEachRegistration(registrationsOfNineTournaments()))) for (const row of rows) insert(storage.sql, table, row);
      storage.sql.exec("DELETE FROM registrations WHERE athlete_id = 1 AND id > ?", 2 * SAVED_ATHLETES);
    });
    const cursors: Cursor[] = [];
    const api = createApi(recordingCursors(storage, cursors), env);
    const headers = { Authorization: (await sentBy("family:ana", new Date().toISOString()))! };
    const ask = async (query: string) => {
      cursors.length = 0;
      const response = await api.request(`/api/v1/account/registrations${query}`, { headers });
      return { shown: (await response.json<unknown[]>()).length, read: cursors.reduce((total, { rowsRead }) => total + rowsRead, 0) };
    };
    await ask("");
    storage.sql.exec("UPDATE athletes SET account_id = 1 WHERE id = 1");
    return { all: await ask(""), ofTournament: await ask("?tournament_id=1") };
  });

  expect(seen, "si el gasto cambió, actualiza también QUOTA.md").toEqual({ all: { shown: 2, read: 22 }, ofTournament: { shown: 1, read: 22 } });
});
