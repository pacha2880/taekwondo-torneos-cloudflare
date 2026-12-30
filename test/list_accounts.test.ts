import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { sentBy } from "../judge/bindings";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";

test("el inspector no ve las cuentas", async () => {
  const response = await runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), async (_, { storage }) => {
    storage.sql.exec("INSERT INTO team_users VALUES (2, 'inspector', 'no-se-usa', 1)");
    storage.sql.exec("INSERT INTO team_user_roles (user_id, role) VALUES (2, 'INSPECTOR')");
    const headers = { Authorization: (await sentBy("inspector", new Date().toISOString()))! };
    return createApi(storage, env).request("/api/v1/accounts", { headers });
  });
  expect([response.status, await response.json()]).toEqual([403, { detail: "No tienes permiso para esta acción" }]);
});
