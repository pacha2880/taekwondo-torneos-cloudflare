import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { twoFighters, withTournament } from "../cases/scene";
import { createApi } from "../src/api";

test.each([
  ["0001-01-01 00:00:00.000000", "0001-01-01T00:00:00Z"],
  ["0050-06-15 10:00:00.000000", "0050-06-15T10:00:00Z"],
  ["0099-12-31 23:59:59.000001", "0099-12-31T23:59:59.000001Z"],
  ["0100-01-01 00:00:00.000000", "0100-01-01T00:00:00Z"],
  ["2026-11-15 13:00:00.000000", "2026-11-15T13:00:00Z"],
])("si los combates empiezan en %s, el primero se estima a esa hora", async (matches_start_at, expected) => {
  await runInDurableObject(env.DATABASE.getByName(matches_start_at), async (_, { storage }) => {
    for (const [table, rows] of Object.entries(withTournament({ matches_start_at }, twoFighters())))
      for (const row of rows) storage.sql.exec(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));
    const response = await createApi(storage, env).request("/api/v1/areas/1/queue");
    expect(await response.json()).toMatchObject([{ estimated_start_at: expected }]);
  });
});
