import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { createUser, team } from "../cases/scene";
import { sentBy } from "../judge/bindings";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";

const createAfter = (existing: string, username: string) =>
  runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), async (_, { storage }) => {
    const { sql } = storage;
    sql.exec("DELETE FROM team_user_roles");
    sql.exec("DELETE FROM team_users");
    for (const { id, username, is_active } of team([existing, []]).team_users!) sql.exec("INSERT INTO team_users VALUES (?, ?, 'no-se-usa', ?)", id!, username!, is_active!);
    const { method, path, body, who } = createUser({ username });
    const headers = { Authorization: (await sentBy(who, new Date().toISOString()))!, "Content-Type": "application/json" };
    return (await createApi(storage, env).request(path, { method, body: body!, headers })).status;
  });

test.each([
  ["ΟΔΟΣ", "οδοσ"],
  ["οδοσ", "ΟΔΟΣ"],
  ["ΟΔΟΣ", "οδος"],
  ["ΣΑΣ", "σασ"],
])("existe %s y se crea %s: solo cambia la mayúscula", async (existing, username) => {
  expect(await createAfter(existing, username)).toBe(409);
});

test("dos nombres que se escriben igual en mayúsculas chocan entre sí", async () => {
  expect(await createAfter("οδος", "οδοσ")).toBe(409);
});

test.each([
  ["ΟΔΟΣ", "οδο"],
  ["Ñandú", "NANDU"],
])("existe %s y se crea %s: es otro nombre", async (existing, username) => {
  expect(await createAfter(existing, username)).toBe(201);
});
