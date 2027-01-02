import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { athlete, category, ranking, registration, scene, withClubInEachRegistration } from "../cases/scene";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";

const festivalOfTwoTournaments = () => {
  const { tournaments, age_divisions, clubs, grade_groups } = scene();
  const [tournament] = tournaments!;
  const [festival] = age_divisions!;
  return {
    clubs: clubs!,
    tournaments: [tournament!, { ...tournament!, id: 2 }],
    age_divisions: [festival!, { ...festival!, id: 2, tournament_id: 2 }],
    grade_groups: grade_groups!,
    categories: [category(1, { age_division_id: 1 }), category(2, { tournament_id: 2, age_division_id: 2 })],
    athletes: [athlete(1, 1), athlete(2, 2)],
    registrations: [registration(1), registration(2, { category_id: 2 })],
  };
};

test("el ranking de un torneo no suma el Festival de otro", async () => {
  const clubs = await runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), async (_, { storage }) => {
    for (const [table, rows] of Object.entries(withClubInEachRegistration(festivalOfTwoTournaments())))
      for (const row of rows) storage.sql.exec(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));
    const ask = async (id: number) => (await (await createApi(storage, env).request(ranking(id).path)).json<{ club_id: number }[]>()).map(({ club_id }) => club_id);
    return [await ask(1), await ask(2)];
  });
  expect(clubs).toEqual([[1], [2]]);
});
