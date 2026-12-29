import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { sentBy } from "../judge/bindings";
import { athlete, category, registration, scene, start } from "../cases/scene";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";

const twoTournamentsInWeighIn = () => {
  const { tournaments, age_divisions, clubs, grade_groups, areas } = scene({}, "REGISTRATION_OPEN");
  const [tournament] = tournaments!;
  const [, division] = age_divisions!;
  return {
    clubs: clubs!,
    tournaments: [tournament!, { ...tournament!, id: 2 }],
    age_divisions: [division!, { ...division!, id: 3, tournament_id: 2 }],
    grade_groups: grade_groups!,
    areas: [{ ...areas![0]!, tournament_id: 2 }, areas![1]!],
    categories: [category(1), category(2, { tournament_id: 2, age_division_id: 3 })],
    athletes: [1, 2, 3, 4, 5].map((id) => athlete(id, 1)),
    registrations: [registration(1), registration(2), registration(3, { weigh_in_status: "PENDING" }), registration(4, { category_id: 2, weigh_in_status: "PENDING" }), registration(5, { category_id: 2, weigh_in_status: "FAILED_FIRST" })],
  };
};

test("iniciar un torneo no toca otro que también está en pesaje", async () => {
  await runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), async (_, { storage }) => {
    const { sql } = storage;
    for (const [table, rows] of Object.entries(twoTournamentsInWeighIn()))
      for (const row of rows) sql.exec(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));
    const { method, path, who } = start();
    const response = await createApi(storage, env).request(path, { method, headers: { Authorization: (await sentBy(who, new Date().toISOString()))! } });

    expect([response.status, (await response.json<{ not_weighed_in: { registration_id: number }[] }>()).not_weighed_in.map(({ registration_id }) => registration_id)]).toEqual([200, [3]]);
    expect(sql.exec("SELECT status FROM tournaments ORDER BY id").toArray()).toEqual([{ status: "IN_PROGRESS" }, { status: "REGISTRATION_OPEN" }]);
    expect(sql.exec("SELECT weigh_in_status FROM registrations WHERE category_id = 2 ORDER BY id").toArray()).toEqual([{ weigh_in_status: "PENDING" }, { weigh_in_status: "FAILED_FIRST" }]);
    expect(sql.exec("SELECT category_id FROM brackets").toArray()).toEqual([{ category_id: 1 }]);
    expect(sql.exec("SELECT area_id FROM categories ORDER BY id").toArray()).toEqual([{ area_id: 2 }, { area_id: null }]);
  });
});
