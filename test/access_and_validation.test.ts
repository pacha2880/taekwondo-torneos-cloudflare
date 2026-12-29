import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { sign } from "hono/jwt";
import { beforeAll, expect, test, vi } from "vitest";
import { access } from "../cases/access";
import { NOW, seeBracket, twoFighters } from "../cases/scene";
import { validation } from "../cases/validation";
import { type Bindings, sentBy } from "../judge/bindings";
import { requireRole } from "../src/access";
import { createApi, type Operation } from "../src/api";
import { DATABASE_NAME } from "../src/index";
import { operations } from "../src/operations";
import { integer, readBody, validate } from "../src/validation";

const showWhatWasUnderstood: Operation = async (call) => {
  const sent = await readBody(call.http);
  await requireRole(call, "CONTROL_TABLE");
  return call.http.json(validate(call.http, { match_id: integer() }, { sent, fields: { round_number: integer(1), red_points: integer(), blue_points: integer() } }), 201);
};

const DECIDED_BEFORE_THE_OPERATION = [401, 403, 422];
const ACCEPTED = ["access-11", "access-12", "validation-16", "validation-17", "validation-22", "validation-25"];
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
  operations.create_round_score = showWhatWasUnderstood;
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(NOW) });
  await runInDurableObject(database, (_, { storage: { sql } }) => {
    for (const { id, username, password_hash, is_active } of team_users!) sql.exec("INSERT INTO team_users VALUES (?, ?, ?, ?)", id!, username!, password_hash!, is_active!);
    for (const { user_id, role } of team_user_roles!) sql.exec("INSERT INTO team_user_roles VALUES (?, ?)", user_id!, role!);
  });
});

for (const { id, request, status, body } of [...access, ...validation].filter(
  (example) => example.request.operation === "create_round_score" && (DECIDED_BEFORE_THE_OPERATION.includes(example.status) || ACCEPTED.includes(example.id)),
))
  test(id, async () => {
    const headers = new Headers();
    const credentials = request.authorization ?? (await sentBy(request.who, NOW));
    if (credentials) headers.set("Authorization", credentials);
    if (request.body !== undefined && request.contentType !== null) headers.set("Content-Type", "application/json");
    const response = await ask(request.path, { method: request.method, headers, body: new TextEncoder().encode(request.body) });
    expect(response).toMatchObject({ status, challenge: status === 401 ? "Bearer" : null, ...(body === undefined ? {} : { body }) });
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

test("un token vencido con firma ajena es inválido, no vencido", async () => {
  const [header, payload] = (await signed({ exp: SECONDS_NOW - 300 })).split(".");
  const [, , otherSignature] = (await signed({})).split(".");
  expect(await askBracket(`Bearer ${header}.${payload}.${otherSignature}`)).toEqual(INVALID);
});

test("un token firmado con otro algoritmo es inválido", async () => {
  expect(await askBracket(`Bearer ${await signed({}, "HS512")}`)).toEqual(INVALID);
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
