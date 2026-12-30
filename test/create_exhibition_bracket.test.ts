import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { sentBy } from "../judge/bindings";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";

const createExhibition = (athlete_ids: unknown[]) =>
  runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), async (_, { storage }) => {
    const headers = { Authorization: (await sentBy("admin", new Date().toISOString()))!, "Content-Type": "application/json" };
    const response = await createApi(storage, env).request("/api/v1/tournaments/1/exhibition-brackets", { method: "POST", headers, body: JSON.stringify({ athlete_ids }) });
    const { detail } = await response.json<{ detail: { type: string; loc: unknown[] }[] }>();
    return detail.map(({ type, loc }) => [type, ...loc]);
  });

test.each([
  ["un solo id mal escrito", ["x"], ["int_parsing", "body", "athlete_ids", 0]],
  ["un solo id que es 0", [0], ["greater_than_equal", "body", "athlete_ids", 0]],
  ["un solo id bien escrito", [1], ["too_short", "body", "athlete_ids"]],
])("%s da un solo error", async (_, athleteIds, expected) => {
  expect(await createExhibition(athleteIds)).toEqual([expected]);
});
