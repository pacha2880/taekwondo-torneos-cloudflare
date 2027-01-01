import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeEach, expect, test } from "vitest";
import { athlete, automatic, bracket, category, fourFighters, match, points, podiums, ranking, registration, type Row, scene, type Scene, tournament, twoFighters, withClubInEachRegistration } from "../cases/scene";
import { createApi } from "../src/api";
import { Database } from "../src/database";
import { DATABASE_NAME } from "../src/index";
import TABLES_BEFORE_COMPETING_CLUB from "./tables_before_competing_club.sql";

const inStorage = <Result>(work: (storage: DurableObjectStorage, state: DurableObjectState) => Result) =>
  runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), (_, state) => work(state.storage, state));

const insert = (sql: SqlStorage, table: string, row: Row) =>
  sql.exec(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));

const fill = (storage: DurableObjectStorage, rows: Scene) =>
  storage.transactionSync(() => {
    storage.sql.exec("PRAGMA defer_foreign_keys = ON");
    for (const [table, content] of Object.entries(withClubInEachRegistration(rows))) for (const row of content) insert(storage.sql, table, row);
  });

const empty = (storage: DurableObjectStorage) =>
  storage.transactionSync(() => {
    storage.sql.exec("PRAGMA defer_foreign_keys = ON");
    for (const { name } of storage.sql.exec<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND sql LIKE '%STRICT%'").toArray()) storage.sql.exec(`DELETE FROM ${name}`);
  });

async function see(storage: DurableObjectStorage, tournamentId = 1) {
  const api = createApi(storage, env);
  const [podium, table] = [await api.request(podiums(null, tournamentId).path), await api.request(ranking(tournamentId).path)];
  expect([podium.status, table.status]).toEqual([200, 200]);
  return { podiums: await podium.json(), ranking: await table.json() };
}

const poomsaeScore = (id: number, score: number): Row => ({ id, registration_id: id, score, recorded_by: "table", recorded_at: "2026-11-15 13:30:00.000000" });
const finished = fourFighters({ ...points(1) }, { ...points(3) }, { ...points(1) });
const decided = twoFighters(points(1));
const poomsae = scene({
  categories: [category(1, { discipline: "POOMSAE" })],
  athletes: [athlete(1, 1), athlete(2, 2)],
  registrations: [registration(1), registration(2)],
  poomsae_scores: [poomsaeScore(1, 8), poomsaeScore(2, 7)],
});
const alone = scene({ athletes: [athlete(1, 1), athlete(2, 2)], registrations: [registration(1)] });
const aloneInPoomsae = scene({ categories: [category(1, { discipline: "POOMSAE" })], athletes: [athlete(1, 1)], registrations: [registration(1)], poomsae_scores: [poomsaeScore(1, 7.5)] });

const changes: [name: string, before: Scene, change: string][] = [
  ...["gold", "silver"].map((medal): [string, Scene, string] => [`puntos de ${medal}`, decided, `UPDATE tournaments SET points_${medal} = 20`]),
  ["puntos de bronce", finished, "UPDATE tournaments SET points_bronze = 20"],
  ["puntos sin pelear", alone, "UPDATE tournaments SET points_without_fight = 20"],
  ["puntos de Festival", scene({ categories: [category(1, { age_division_id: 1 })], athletes: [athlete(1, 1)], registrations: [registration(1)] }), "UPDATE tournaments SET points_festival = 20"],
  ["división que pasa a Festival", decided, "UPDATE age_divisions SET position = 5 WHERE id = 1; UPDATE age_divisions SET position = 0 WHERE id = 2"],
  ["nombre del grupo de grado", decided, "UPDATE grade_groups SET name = 'Otro'"],
  ["mínimo de oro", aloneInPoomsae, "UPDATE grade_groups SET poomsae_min_gold = 7"],
  ["mínimo de plata", aloneInPoomsae, "UPDATE grade_groups SET poomsae_min_silver = 7.8"],
  ["mínimo de bronce", { ...aloneInPoomsae, poomsae_scores: [poomsaeScore(1, 6.5)] }, "UPDATE grade_groups SET poomsae_min_bronze = 6.8"],
  ["nombre del club", decided, "UPDATE clubs SET name = 'Otro' WHERE id = 1"],
  ["nombre del atleta", decided, "UPDATE athletes SET name = 'Otro' WHERE id = 1"],
  ["club de la inscripción", decided, "UPDATE registrations SET club_id = 3 WHERE id = 1"],
  ["categoría nueva", decided, "INSERT INTO categories SELECT 2, tournament_id, discipline, gender, age_label, min_age, max_age, weight_label, min_weight, max_weight, rounds_to_win, grade_group_id, age_division_id, weight_position, area_id FROM categories"],
  ["categoría borrada", scene({ categories: [category(1), category(2)] }), "DELETE FROM categories WHERE id = 2"],
  ["torneo de la categoría", { ...alone, tournaments: [...alone.tournaments!, { ...alone.tournaments![0]!, id: 2 }] }, "UPDATE categories SET tournament_id = 2"],
  ["disciplina", poomsae, "UPDATE categories SET discipline = 'SPARRING'"],
  ["género", decided, "UPDATE categories SET gender = 'FEMALE'"],
  ["edad", decided, "UPDATE categories SET age_label = 'Otra'"],
  ["peso", decided, "UPDATE categories SET weight_label = 'Otro'"],
  ["grupo de la categoría", decided, "UPDATE categories SET grade_group_id = NULL"],
  ["división de la categoría", decided, "UPDATE categories SET age_division_id = 1"],
  ["llave de otra categoría", { ...decided, categories: [category(1), category(2)] }, "UPDATE brackets SET category_id = 2"],
  ["combates nuevos", { ...decided, matches: [] }, "INSERT INTO matches (bracket_id, round_number, slot, athlete_red_id, athlete_blue_id, winner_id, status) VALUES (1, 1, 0, 1, 2, 1, 'FINISHED')"],
  ["combates borrados", decided, "DELETE FROM matches"],
  ["ganador", decided, "UPDATE matches SET winner_id = 2"],
  ["estado del combate", decided, "UPDATE matches SET status = 'WALKOVER'"],
  ["retirado", scene({ ...decided, matches: [match(1, 1, 0, 1, 2, automatic(1))] }), "UPDATE matches SET forfeited_athlete_id = 2"],
  ["atleta rojo", { ...decided, athletes: [athlete(1, 1), athlete(2, 2), athlete(3, 3)], matches: [match(1, 1, 0, 1, 2, points(2))] }, "UPDATE matches SET athlete_red_id = 3"],
  ["atleta azul", { ...decided, athletes: [athlete(1, 1), athlete(2, 2), athlete(3, 3)] }, "UPDATE matches SET athlete_blue_id = 3"],
  ["enlace con la final", finished, "UPDATE matches SET next_match_id = NULL WHERE id = 1; UPDATE matches SET next_match_id = 1 WHERE id = 3"],
  ["llave del combate", { ...decided, categories: [category(1), category(2)], brackets: [bracket(2), bracket(2, { id: 2, category_id: 2 })] }, "UPDATE matches SET bracket_id = 2"],
  ["inscripción nueva", alone, "INSERT INTO registrations (athlete_id, category_id, weigh_in_status) VALUES (2, 1, 'CLEARED')"],
  ["inscripción borrada", alone, "DELETE FROM registrations"],
  ["pesaje", alone, "UPDATE registrations SET weigh_in_status = 'DISQUALIFIED'"],
  ["atleta de la inscripción", alone, "UPDATE registrations SET athlete_id = 2"],
  ["categoría de la inscripción", { ...alone, categories: [category(1), category(2)] }, "UPDATE registrations SET category_id = 2"],
  ["nota nueva", { ...poomsae, poomsae_scores: [poomsaeScore(1, 8)] }, "INSERT INTO poomsae_scores (registration_id, score, recorded_by, recorded_at) VALUES (2, 9, 'table', '2026-11-15 13:30:00.000000')"],
  ["nota borrada", poomsae, "DELETE FROM poomsae_scores WHERE id = 1"],
  ["nota corregida", poomsae, "UPDATE poomsae_scores SET score = 9 WHERE id = 2"],
  ["nota de otra inscripción", { ...poomsae, poomsae_scores: [poomsaeScore(1, 8)] }, "UPDATE poomsae_scores SET registration_id = 2"],
];

beforeEach(() => inStorage(empty));

for (const [name, before, change] of changes)
  test(`después de un cambio no queda un resultado viejo: ${name}`, () =>
    inStorage(async (storage) => {
      fill(storage, before);
      const old = await see(storage);
      storage.sql.exec(change);
      const seen = await see(storage);
      storage.sql.exec("DELETE FROM calculated_results");
      expect(seen).toEqual(await see(storage));
      expect(seen, "el cambio elegido no cambia nada: no prueba nada").not.toEqual(old);
    }));

test("el club del atleta no borra lo guardado: cuenta el de su inscripción", () =>
  inStorage(async (storage) => {
    fill(storage, decided);
    const calculated = await see(storage);
    storage.sql.exec("UPDATE athletes SET club_id = 3 WHERE id = 1");
    expect(storage.sql.exec("SELECT name FROM calculated_results ORDER BY name").toArray()).toEqual([{ name: "podiums" }, { name: "ranking" }]);
    expect(await see(storage)).toEqual(calculated);
  }));

test("cada torneo tiene lo suyo", () =>
  inStorage(async (storage) => {
    fill(storage, { ...decided, tournaments: [...decided.tournaments!, { ...decided.tournaments![0]!, id: 2 }] });
    expect((await see(storage)).podiums).toHaveLength(1);
    expect(await see(storage, 2)).toEqual({ podiums: [], ranking: [] });
    expect(await see(storage, 2)).toEqual({ podiums: [], ranking: [] });
  }));

test("lo guardado se usa mientras nada cambie", () =>
  inStorage(async (storage) => {
    fill(storage, decided);
    const calculated = await see(storage);
    expect(storage.sql.exec("SELECT tournament_id, name FROM calculated_results ORDER BY name").toArray()).toEqual([{ tournament_id: 1, name: "podiums" }, { tournament_id: 1, name: "ranking" }]);
    expect(await see(storage)).toEqual(calculated);
    storage.sql.exec("UPDATE calculated_results SET body = '[]'");
    expect(await see(storage)).toEqual({ podiums: [], ranking: [] });
  }));

test("una base creada antes recibe la tabla y sus disparadores sin perder datos", () =>
  inStorage(async (storage, state) => {
    const objects = () => storage.sql.exec("SELECT type, name FROM sqlite_master WHERE name NOT LIKE '\\_cf%' ESCAPE '\\' ORDER BY type, name").toArray();
    const current = objects();
    for (const { name } of storage.sql.exec<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'trigger'").toArray()) storage.sql.exec(`DROP TRIGGER ${name}`);
    storage.sql.exec("DROP TABLE calculated_results");
    fill(storage, decided);
    new Database(state, env);
    expect(objects()).toEqual(current);
    expect(storage.sql.exec("SELECT count(*) AS athletes FROM athletes").one()).toEqual({ athletes: 2 });
    expect((await see(storage)).podiums).toHaveLength(1);
  }));

test("una base con las tablas de antes recibe el club de cada inscripción, una sola vez y sin perder datos", () =>
  runInDurableObject(env.DATABASE.getByName("tablas de antes"), async (_, state) => {
    const { storage } = state;
    const { sql } = storage;
    const triggers = () => sql.exec("SELECT name, sql FROM sqlite_master WHERE type = 'trigger' ORDER BY name").toArray();
    const columns = () => sql.exec("SELECT name, type, \"notnull\" FROM pragma_table_info('registrations') ORDER BY cid").toArray();
    const references = () => sql.exec("SELECT \"from\", \"table\", \"to\" FROM pragma_foreign_key_list('registrations') ORDER BY \"from\"").toArray();
    const shape = () => ({ triggers: triggers(), columns: columns(), references: references() });
    const current = shape();
    await storage.deleteAll();
    sql.exec(TABLES_BEFORE_COMPETING_CLUB);
    expect(shape()).not.toEqual(current);

    const tournaments = [tournament(1, "FINISHED"), tournament(2, "IN_PROGRESS")];
    const before = { ...decided, tournaments, registrations: [...decided.registrations!, registration(3, { athlete_id: 1, category_id: 2 })], categories: [category(1), category(2, { tournament_id: 2, age_division_id: 3, grade_group_id: null })], age_divisions: [...decided.age_divisions!, { id: 3, tournament_id: 2, position: 1, name: "Cadete", from_age: 10 }] };
    storage.transactionSync(() => {
      sql.exec("PRAGMA defer_foreign_keys = ON");
      for (const [table, rows] of Object.entries(before)) for (const row of rows) insert(sql, table, row);
      sql.exec("INSERT INTO calculated_results VALUES (1, 'podiums', '[]')");
    });
    const clubs = () => sql.exec<{ club_id: number }>("SELECT club_id FROM registrations ORDER BY id").toArray().map(({ club_id }) => club_id);

    new Database(state, env);
    expect(shape()).toEqual(current);
    expect(clubs()).toEqual([1, 2, 1]);
    expect((await see(storage)).podiums).toMatchObject([{ gold: { club_id: 1 }, silver: { club_id: 2 } }]);

    sql.exec("UPDATE athletes SET club_id = 3 WHERE id = 1");
    new Database(state, env);
    expect(clubs()).toEqual([1, 2, 1]);
    expect((await see(storage)).ranking).toMatchObject([{ club_id: 1 }, { club_id: 2 }]);
  }));
