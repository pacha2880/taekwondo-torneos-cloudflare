import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { sign } from "hono/jwt";
import { beforeAll, expect, test, vi } from "vitest";
import { loadRound, NOW, seeBracket, twoFighters } from "../cases/scene";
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

const sendRound = async (contentType: string) => {
  const { method, path, body } = loadRound(1, 1, 5, 3);
  return ask(path, { method, body: body!, headers: { Authorization: `Bearer ${await signed({})}`, "Content-Type": contentType } });
};

test.each(["application/json", "Application/JSON", "application/json;charset=utf-8", "application/json ; charset=utf-8", "application/problem+json", "application/json-patch+json"])(
  "un cuerpo %s se lee como JSON",
  async (contentType) => {
    expect(await sendRound(contentType)).toMatchObject({ status: 404, body: { detail: "Combate no encontrado" } });
  },
);

test.each(["application/json-seq", "application/json.v1", "application/problem+json-seq", "application/json, text/plain", "application/jsonp", "text/json"])(
  "un cuerpo %s no es application/json",
  async (contentType) => {
    expect(await sendRound(contentType)).toMatchObject({
      status: 422,
      body: { detail: [{ type: "model_attributes_type", loc: ["body"], msg: "Tiene que ser un objeto JSON", input: loadRound(1, 1, 5, 3).body }] },
    });
  },
);
