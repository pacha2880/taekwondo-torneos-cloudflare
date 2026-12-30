import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeAll, expect, test } from "vitest";
import { sentBy } from "../judge/bindings";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";
import { withoutCaseOrAccents } from "../src/text_search";

const database = env.DATABASE.getByName(DATABASE_NAME);

beforeAll(() =>
  runInDurableObject(database, (_, { storage: { sql } }) => {
    sql.exec("INSERT INTO clubs (id, name) VALUES (1, 'Club inventado')");
    sql.exec("INSERT INTO athletes (id, name, ci, birth_date, gender, grade, weight_kg, club_id) VALUES (1, 'Luis Inventado', '7000002', '2014-01-01', 'MALE', 'KUP_10', 40, 1)");
  }),
);

const search = (q: string) =>
  runInDurableObject(database, async (_, { storage }) => {
    const headers = { Authorization: (await sentBy("admin", new Date().toISOString()))! };
    const response = await createApi(storage, env).request(`/api/v1/athletes?q=${encodeURIComponent(q)}`, { headers });
    return (await response.json<{ id: number }[]>()).map(({ id }) => id);
  });

test.each([
  ["inventado", [1]],
  ["7000002", [1]],
  ["inventado7000002", []],
  ["7000002luis", []],
])("buscar %s mira el nombre y el CI por separado", async (q, found) => {
  expect(await search(q)).toEqual(found);
});

test.each([
  ["PÉREZ", "perez"],
  ["Pe\u0301rez", "perez"],
  ["Ñandú", "nandu"],
  ["Strauß", "strauss"],
  ["STRAUẞ", "strauss"],
  ["ΟΔΟΣ", "οδοσ"],
  ["Işık", "isık"],
  ["Iñaki", "inaki"],
  ["İnci", "inci"],
])("%s se compara como %s", (written, compared) => {
  expect(withoutCaseOrAccents(written)).toBe(compared);
});

test("la ı sin punto es otra letra: buscar una no trae la otra", async () => {
  await runInDurableObject(database, (_, { storage: { sql } }) =>
    sql.exec("INSERT INTO athletes (id, name, birth_date, gender, grade, weight_kg, club_id) VALUES (2, 'Ipek Inventada', '2014-01-01', 'FEMALE', 'KUP_10', 40, 1), (3, 'ıpek Inventada', '2014-01-01', 'FEMALE', 'KUP_10', 40, 1)"),
  );
  expect(await search("ipek")).toEqual([2]);
  expect(await search("ıpek")).toEqual([3]);
});
