import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { createAthlete, createClub, createTournament, editTournament, listCategories, replaceStructure } from "../cases/requests";
import type { Request } from "../cases/scene";
import { sentBy } from "../judge/bindings";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";

const NEXT_LINE = "\u0085";
const UTF8_MARK = "\ufeff";
const athlete = { name: "Ana Paz", birth_date: "2014-01-01", gender: "male", grade: "kup_10", weight_kg: 40, club_id: 1 };

const answersTo = (...requests: Request[]) =>
  runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), async (_, { storage }) => {
    for (const table of ["athletes", "clubs", "areas", "categories", "weight_limits", "age_divisions", "grade_groups", "tournaments", "sqlite_sequence"]) storage.sql.exec(`DELETE FROM ${table}`);
    const answers = [];
    for (const { method, path, body, who } of requests) {
      const headers = { Authorization: (await sentBy(who, new Date().toISOString()))!, "Content-Type": "application/json" };
      const response = await createApi(storage, env).request(path, { method, body, headers });
      answers.push({ status: response.status, body: await response.json() });
    }
    return answers;
  });

const answerTo = async (...requests: Request[]) => (await answersTo(...requests)).at(-1);
const newTournament = createTournament({ name: "Copa", date: "2027-05-05", location: "El Alto" });
const structureNamed = (group: string, division: string) =>
  replaceStructure({ grade_groups: [{ id: 3, name: group, from_grade: "kup_10" }], age_divisions: [{ name: division, from_age: 10, weight_limits: { male: [], female: [] } }] });

test.each(["\t", "\n", "\v", "\f", "\r", " ", NEXT_LINE, "\u00a0", "\u1680", "\u2003", "\u2028", "\u2029", "\u202f", "\u205f", "\u3000"])("%j es un espacio: se quita de los costados y no del medio", async (space) => {
  expect(await answerTo(createClub({ name: `${space}Los${space}Tigres${space}${space}` }))).toMatchObject({ status: 201, body: { name: `Los${space}Tigres` } });
  expect(await answerTo(createClub({ name: `${space}🥋${space}` }))).toMatchObject({ status: 201, body: { name: "🥋" } });
  expect(await answerTo(createClub({ name: space }))).toMatchObject({ status: 422, body: { detail: [{ type: "string_too_short", input: space }] } });
});

test.each([UTF8_MARK, "\u200b"])("%j no es un espacio: es una letra más", async (letter) => {
  expect(await answerTo(createClub({ name: `${letter}Tigres${letter}` }))).toMatchObject({ status: 201, body: { name: `${letter}Tigres${letter}` } });
});

test("un CI con la marca de UTF-8 no cumple el formato, y con espacios sí", async () => {
  const createWithCi = (ci: string) => answerTo(createClub({ name: "Tigres" }), createAthlete({ ...athlete, ci }));
  expect(await createWithCi(`7654321${UTF8_MARK}`)).toMatchObject({ status: 422, body: { detail: [{ type: "value_error", loc: ["body", "ci"] }] } });
  expect(await createWithCi(`${NEXT_LINE}7654321`)).toMatchObject({ status: 201, body: { ci: "7654321" } });
});

test("un número escrito como texto vale con espacios alrededor, y con la marca de UTF-8 no", async () => {
  const createWithNumbers = (around: string) => answerTo(createClub({ name: "Tigres" }), createAthlete({ ...athlete, has_no_ci: true, weight_kg: `${around}40.5${around}`, height_cm: `${around}150${around}` }));
  expect(await createWithNumbers(NEXT_LINE)).toMatchObject({ status: 201, body: { weight_kg: 40.5, height_cm: 150 } });
  expect(await createWithNumbers(UTF8_MARK)).toMatchObject({ status: 422, body: { detail: [{ type: "float_parsing" }, { type: "int_parsing" }] } });
  expect(await answerTo(listCategories(`?tournament_id=${encodeURIComponent(`${UTF8_MARK}1`)}`, "admin"))).toMatchObject({ status: 422, body: { detail: [{ type: "int_parsing" }] } });
});

test("dos atletas se parecen aunque entre el nombre y el apellido haya otro espacio", async () => {
  const [, first, second] = await answersTo(createClub({ name: "Tigres" }), createAthlete({ ...athlete, has_no_ci: true }), createAthlete({ ...athlete, has_no_ci: true, name: `Ana${NEXT_LINE} Paz` }));
  expect(second).toMatchObject({ status: 201, body: { similar_athlete_ids: [(first!.body as { id: number }).id] } });
});

test("los nombres de la estructura se comparan y se guardan sin los espacios de los costados", async () => {
  expect(await answerTo(newTournament, structureNamed(NEXT_LINE, "Cadete"))).toMatchObject({ status: 422, body: { detail: "Hay grupos de grado sin nombre" } });
  expect(await answerTo(newTournament, structureNamed("Única", `Festival${NEXT_LINE}`))).toMatchObject({ status: 422, body: { detail: "Festival es fijo: no se envía en la estructura" } });
  expect(await answerTo(newTournament, structureNamed(`Única${NEXT_LINE}`, `${NEXT_LINE}Cadete`))).toMatchObject({
    status: 200,
    body: { grade_groups: [{ name: "Única" }], age_divisions: [{ name: "Festival" }, { name: "Cadete" }] },
  });
});

test("un texto muy largo de espacios se recorta sin tardar", async () => {
  const spaces = " ".repeat(200_000);
  expect(await answerTo(newTournament, editTournament({ name: `${spaces}a${spaces}b${spaces}` }))).toMatchObject({ status: 422, body: { detail: [{ type: "string_too_long" }] } });
  expect(await answerTo(newTournament, editTournament({ name: `${spaces}Copa${spaces}` }))).toMatchObject({ status: 200, body: { name: "Copa" } });
}, 5_000);
