import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { scryptSync } from "node:crypto";
import { expect, test, vi } from "vitest";
import { ADMIN_PASSWORD, login, loginWithBody, passwordOf, type Request, team } from "../cases/scene";
import { storedValue } from "../judge/passwords";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";
import { isSamePassword, storedPassword } from "../src/passwords";

vi.mock("node:crypto", async (importOriginal) => {
  const crypto = await importOriginal<typeof import("node:crypto")>();
  return { ...crypto, scryptSync: vi.fn(crypto.scryptSync) };
});

const database = env.DATABASE.getByName(DATABASE_NAME);
const { team_users } = team(["table", ["CONTROL_TABLE"]], ["inactive_table", ["CONTROL_TABLE"], false]);
const REAL_COST = { N: 32768, r: 8, p: 3 };

const answerTo = ({ path, method, body, contentType }: Request) =>
  runInDurableObject(database, async (_, { storage }) => {
    storage.sql.exec("DELETE FROM team_users");
    for (const row of team_users!) storage.sql.exec("INSERT INTO team_users VALUES (?, ?, ?, ?)", ...[row.id!, row.username!, row.password_hash!, row.is_active!].map(storedValue));
    vi.mocked(scryptSync).mockClear();
    const response = await createApi(storage, env).request(path, { method, body, headers: { "Content-Type": contentType! } });
    return { status: response.status, body: await response.json<{ detail: unknown }>() };
  });

const statusOf = async (request: Request) => (await answerTo(request)).status;

test.each([
  ["no existe", login("nadie")],
  ["está desactivado", login("inactive_table")],
  ["es el administrador con otra contraseña", login("admin", "otra")],
])("si el usuario %s, igual se calcula una contraseña", async (_, request) => {
  expect(await statusOf(request)).toBe(401);
  expect(scryptSync).toHaveBeenCalledTimes(1);
  expect(vi.mocked(scryptSync).mock.calls[0]![3]).toMatchObject(REAL_COST);
});

test("el administrador entra con su contraseña", async () => {
  expect(await statusOf(login("admin", ADMIN_PASSWORD))).toBe(200);
});

test("un multipart con el tipo en mayúsculas vale", async () => {
  const body = ["username", "password"].map((name) => `--Limite\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${name === "username" ? "table" : passwordOf("table")}\r\n`).join("");
  expect(await statusOf(loginWithBody(`${body}--Limite--\r\n`, "MULTIPART/FORM-DATA; BOUNDARY=Limite"))).toBe(200);
});

const missing = (name: string) => ({ type: "missing", loc: ["body", name], msg: "Falta este campo", input: null });

test.each([
  ["vacío", "", 422, [missing("username"), missing("password")]],
  ["sin ningún campo", "--Limite--\r\n", 422, [missing("username"), missing("password")]],
  ["que no es un formulario", "a", 400, "No se pudo leer el formulario"],
  ["vacío que no dice su boundary", "", 400, "No se pudo leer el formulario", "multipart/form-data"],
])("un multipart %s", async (_, body, status, detail, contentType = "multipart/form-data; boundary=Limite") => {
  expect(await answerTo(loginWithBody(body, contentType))).toEqual({ status, body: { detail } });
});

test("una contraseña guardada se reconoce, y otra no", () => {
  const stored = storedPassword("contraseña 🥋");
  expect(stored).toMatch(/^scrypt\$32768\$8\$3\$/);
  expect(isSamePassword("contraseña 🥋", stored)).toBe(true);
  expect(isSamePassword("contraseña 🥊", stored)).toBe(false);
});

test("lo guardado con otra forma no coincide con ninguna contraseña", () => {
  expect(isSamePassword("clave", "clave")).toBe(false);
  expect(isSamePassword("clave", "$argon2id$v=19$m=65536,t=3,p=4$c2Fs$Y2xhdmU")).toBe(false);
});
