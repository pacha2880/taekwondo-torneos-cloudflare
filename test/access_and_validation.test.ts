import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { sign } from "hono/jwt";
import { beforeAll, expect, test, vi } from "vitest";
import { loadRound, NOW, roundWithBody, seeBracket, twoFighters, updateUser } from "../cases/scene";
import type { Bindings } from "../judge/bindings";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";

const SECONDS_NOW = Date.parse(NOW) / 1000;
const { team_users, team_user_roles } = twoFighters();
const database = env.DATABASE.getByName(DATABASE_NAME);

const ask = (path: string, init: RequestInit) =>
  runInDurableObject(database, async (_, { storage }) => {
    const response = await createApi(storage, env).request(path, init);
    return { status: response.status, challenge: response.headers.get("WWW-Authenticate"), body: await response.json() };
  });

const askBracket = (authorization: string) => ask(seeBracket(99).path, { headers: { Authorization: authorization } });
const signed = (claims: Record<string, unknown>, algorithm: "HS256" | "HS512" = "HS256") =>
  sign({ sub: "table", team: true, exp: SECONDS_NOW + 60, ...claims }, (env as Bindings).SECRET_KEY, algorithm);

const rejected = (detail: string) => ({ status: 401, challenge: "Bearer", body: { detail } });
const INVALID = rejected("Token inválido");
const EXPIRED = rejected("El token venció; inicia sesión de nuevo");
const IDENTIFIED = { status: 404, challenge: null, body: { detail: "Categoría no encontrada" } };

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(NOW) });
  await runInDurableObject(database, (_, { storage: { sql } }) => {
    for (const { id, username, password_hash, is_active } of team_users!) sql.exec("INSERT INTO team_users VALUES (?, ?, ?, ?)", id!, username!, password_hash!, is_active!);
    for (const { user_id, role } of team_user_roles!) sql.exec("INSERT INTO team_user_roles VALUES (?, ?)", user_id!, role!);
  });
});

test.each<[string, Record<string, unknown>, object]>([
  ["vencido hace 29 segundos", { exp: SECONDS_NOW - 29 }, IDENTIFIED],
  ["vencido hace 31 segundos", { exp: SECONDS_NOW - 31 }, EXPIRED],
  ["creado 29 segundos en el futuro", { iat: SECONDS_NOW + 29 }, IDENTIFIED],
  ["creado 31 segundos en el futuro", { iat: SECONDS_NOW + 31 }, INVALID],
  ["sin sub", { sub: undefined }, INVALID],
  ["un usuario del equipo que se llama como el administrador", { sub: "admin" }, INVALID],
  ["el administrador", { sub: "admin", team: undefined }, IDENTIFIED],
])("token opcional %s", async (_, claims, expected) => {
  expect(await askBracket(`Bearer ${await signed(claims)}`)).toEqual(expected);
});

test("un token firmado con otro algoritmo es inválido", async () => {
  expect(await askBracket(`Bearer ${await signed({}, "HS512")}`)).toEqual(INVALID);
});

test("sin token, el 401 lleva la cabecera WWW-Authenticate", async () => {
  expect(await ask(loadRound(1, 1, 5, 3, null).path, { method: "POST" })).toEqual(rejected("No autenticado: falta el token de acceso"));
});

test("la palabra Bearer vale en minúsculas", async () => {
  expect(await askBracket(`bearer ${await signed({ exp: SECONDS_NOW - 300 })}`)).toEqual(EXPIRED);
});

test("un número de la ruta mal escrito responde 422 con su lugar", async () => {
  expect(await ask(seeBracket("abc").path, {})).toMatchObject({
    status: 422,
    body: { detail: [{ type: "int_parsing", loc: ["path", "category_id"], msg: "Tiene que ser un número entero", input: "abc" }] },
  });
});

const askForText = async (path: string, method: string, body: string) => {
  const headers = { Authorization: `Bearer ${await signed({ sub: "admin", team: undefined })}`, "Content-Type": "application/json" };
  return runInDurableObject(database, async (_, { storage }) => (await createApi(storage, env).request(path, { method, headers, body })).text());
};
const problemsOf = (text: string) => JSON.parse(text).detail.map(({ type, loc }: { type: string; loc: unknown[] }) => [type, ...loc]);

test.each([
  ["el mayor entero que JavaScript guarda exacto", "9007199254740991", "less_than_equal"],
  ["el siguiente que no guarda exacto", "9007199254740993", "less_than_equal"],
  ["un entero de 20 cifras", "12345678901234567890", "less_than_equal"],
  ["un entero negativo de 20 cifras", "-12345678901234567890", "greater_than_equal"],
])("el input de un 422 es %s, tal como llegó", async (_, number, type) => {
  const { path, method } = roundWithBody("");
  const wrongNumber = await askForText(path, method, `{"round_number":1,"red_points":${number},"blue_points":3}`);
  expect(problemsOf(wrongNumber)).toEqual([[type, "body", "red_points"]]);
  expect(wrongNumber).toContain(`"input":${number}}`);

  const incomplete = await askForText(path, method, `{"round_number":1,"red_points":${number}}`);
  expect(problemsOf(incomplete)).toEqual([[type, "body", "red_points"], ["missing", "body", "blue_points"]]);
  expect(incomplete).toContain(`"input":{"round_number":1,"red_points":${number}}`);

  const notAnObject = await askForText(path, method, number);
  expect(problemsOf(notAnObject)).toEqual([["model_attributes_type", "body"]]);
  expect(notAnObject).toContain(`"input":${number}}`);

  const { path: userPath, method: patch } = updateUser(1, {});
  const others = await askForText(userPath, patch, `{"is_active":${number},"password":${number},"roles":[${number}],"otro":${number}}`);
  expect(problemsOf(others)).toEqual([["string_type", "body", "password"], ["enum", "body", "roles", 0], ["bool_parsing", "body", "is_active"], ["extra_forbidden", "body", "otro"]]);
  expect(others.split(`"input":${number}}`)).toHaveLength(5);
});

test("un número que no entra en JavaScript también vuelve tal como llegó", async () => {
  const { path, method } = roundWithBody("");
  const text = await askForText(path, method, '{"round_number":1,"red_points":1e400,"blue_points":3}');
  expect(problemsOf(text)).toEqual([["int_from_float", "body", "red_points"]]);
  expect(text).toContain('"input":1e400}');
});
