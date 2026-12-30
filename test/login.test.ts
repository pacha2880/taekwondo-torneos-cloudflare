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

const answerTo = ({ path, method, body, contentType }: Request, address?: string) =>
  runInDurableObject(database, async (_, { storage }) => {
    storage.sql.exec("DELETE FROM team_users");
    for (const row of team_users!) storage.sql.exec("INSERT INTO team_users VALUES (?, ?, ?, ?)", ...[row.id!, row.username!, row.password_hash!, row.is_active!].map(storedValue));
    vi.mocked(scryptSync).mockClear();
    const response = await createApi(storage, env).request(path, { method, body, headers: { "Content-Type": contentType!, ...(address && { "CF-Connecting-IP": address }) } });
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

const fieldsOfTheTable = { username: "table", password: passwordOf("table") };

const multipartWithParts = (parts: string[]) => loginWithBody(`${parts.map((part) => `--Limite\r\n${part}\r\n`).join("")}--Limite--\r\n`, 'multipart/form-data; boundary="Limite"');

const multipartWithHeaders = (headersOf: (name: string) => string, fields: Record<string, string> = fieldsOfTheTable) =>
  multipartWithParts(Object.entries(fields).map(([name, value]) => `${headersOf(name)}\r\n\r\n${value}`));

const statusWithPassword = (password: string) => {
  const { path, method, body, contentType } = multipartWithHeaders((name) => `Content-Disposition: form-data; name=${name}`, { username: "table", password });
  return runInDurableObject(database, async (_, { storage }) => {
    storage.sql.exec("DELETE FROM team_users");
    storage.sql.exec("INSERT INTO team_users VALUES (1, 'table', ?, 1)", storedPassword(password));
    return (await createApi(storage, env).request(path, { method, body, headers: { "Content-Type": contentType! } })).status;
  });
};

test.each<[string, (name: string) => string]>([
  ["el nombre sin comillas", (name) => `Content-Disposition: form-data; name=${name}`],
  ["el nombre sin comillas, después del tipo", (name) => `Content-Type: text/plain; charset=utf-8\r\nContent-Disposition: form-data; name=${name}`],
  ["el nombre entre comillas, después del tipo", (name) => `Content-Type: text/plain; charset=utf-8\r\nContent-Disposition: form-data; name="${name}"`],
  ["la cabecera en minúsculas y el nombre sin comillas", (name) => `content-disposition: form-data; name=${name}`],
])("un multipart vale con %s", async (_, headersOf) => {
  expect(await statusOf(multipartWithHeaders(headersOf))).toBe(200);
});

test("en un multipart, un nombre entre comillas con un signo igual es otro campo", async () => {
  const request = multipartWithHeaders((name) => `Content-Disposition: form-data; name="${name}"`, { ...fieldsOfTheTable, "a=username": "nadie" });
  expect(await statusOf(request)).toBe(200);
});

test.each(["filename=clave.txt", "filename=clave.txt; filename*=utf-8''clave.txt", 'filename=""'])("en un multipart, un campo con %s es un archivo", async (file) => {
  const request = multipartWithHeaders((name) => `Content-Disposition: form-data; name=${name}; ${file}`);
  expect(await answerTo(request)).toMatchObject({ status: 422, body: { detail: [{ type: "string_type" }, { type: "string_type" }] } });
});

test("lo que sigue al separador final de un multipart no cuenta", async () => {
  const { body, contentType } = multipartWithHeaders((name) => `Content-Disposition: form-data; name=${name}`);
  expect(await statusOf(loginWithBody(`${body}${"una línea\r\n".repeat(20)}`, contentType!))).toBe(200);
});

const REPEATED_HEADER = "Content-Disposition: form-data; name=a\r\n".repeat(20_000);

test.each([
  ["comillas sin cerrar", `--L\r\nX: "${'\\"'.repeat(1_000_000)}\r\n\r\nx\r\n--L--\r\n`, "boundary=L"],
  ["miles de cabeceras", `--L\r\n${REPEATED_HEADER}\r\nx\r\n--L--\r\n`, "boundary=L"],
  ["miles de cabeceras separadas por \\n", `--L\n${REPEATED_HEADER.replaceAll("\r", "")}\nx\n--L--\n`, "boundary=L"],
  ["miles de cabeceras separadas por \\r", `--L\r\n${REPEATED_HEADER.replaceAll("\n", "")}\r\n\r\nx\r\n--L--\r\n`, "boundary=L"],
  ["miles de cabeceras tras un separador en medio de una línea", `\r\n\r\nxx--L\r\n${REPEATED_HEADER}\r\nx\r\n--L--\r\n`, "boundary=L"],
  ["miles de cabeceras y otro boundary entre comillas", `\r\n--L\r\n${REPEATED_HEADER}\r\nx\r\n--L--\r\n`, 'x="; boundary=Z"; boundary=L'],
  ["un boundary enorme que casi coincide", `\n--${"a".repeat(29_999)}b`.repeat(30), `boundary=${"a".repeat(30_000)}`],
  ["cientos de miles de parámetros", `--L\r\nContent-Disposition: form-data; name="a"${";a=1".repeat(500_000)}\r\n\r\nx\r\n--L--\r\n`, "boundary=L"],
  ["miles de cabeceras y una barra en el boundary", `\r\n--LM\r\n${REPEATED_HEADER}\r\nx\r\n--LM--\r\n`, 'boundary="L\\M"'],
])("un multipart con %s se responde enseguida", async (_, body, boundary) => {
  const start = performance.now();
  expect(await statusOf(loginWithBody(body, `multipart/form-data; ${boundary}`))).toBeOneOf([400, 422]);
  expect(performance.now() - start).toBeLessThan(500);
});

test.each([
  [256, 200],
  [257, 400],
])("un multipart con un boundary de %i letras responde %i", async (length, status) => {
  const { body } = multipartWithHeaders((name) => `Content-Disposition: form-data; name="${name}"`);
  const boundary = "L".repeat(length);
  expect(await statusOf(loginWithBody(body!.replaceAll("--Limite", `--${boundary}`), `multipart/form-data; boundary=${boundary}`))).toBe(status);
});

test.each([
  [30_000, 200],
  [40_000, 400],
])("un multipart con %i letras de cabeceras en un campo responde %i", async (length, status) => {
  const withLength = (header: string) => `${header}${"x".repeat(length - header.length)}`;
  expect(await statusOf(multipartWithHeaders((name) => withLength(`Content-Disposition: form-data; name="${name}"\r\nX: `)))).toBe(status);
});

test("en un multipart, el separador en medio de un valor es parte del valor", async () => {
  const password = "x--Limite\r\nContent-Disposition: form-data; name=a\r\n\r\nb";
  expect(await statusWithPassword(password)).toBe(200);
});

test.each([" clave ", "clave\r\n", "clave\r", "\r\n\r\nclave"])("en un multipart, la contraseña %j llega con sus espacios y saltos", async (password) => {
  expect(await statusWithPassword(password)).toBe(200);
});

test("una contraseña que parece una cabecera llega tal cual en un multipart", async () => {
  expect(await statusWithPassword("Content-Disposition: form-data; name=ñ")).toBe(200);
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

test("un formulario que empieza con ? no trae username, sino otro campo", async () => {
  const body = `?username=table&password=${encodeURIComponent(passwordOf("table"))}`;
  expect(await answerTo(loginWithBody(body, "application/x-www-form-urlencoded"))).toEqual({ status: 422, body: { detail: [missing("username")] } });
});

test("un formulario que empieza con la marca de UTF-8 no trae username, sino otro campo", async () => {
  const body = `\ufeffusername=table&password=${encodeURIComponent(passwordOf("table"))}`;
  expect(await answerTo(loginWithBody(body, "application/x-www-form-urlencoded"))).toEqual({ status: 422, body: { detail: [missing("username")] } });
});

test.each(["\ufeff", encodeURIComponent("\ufeff")])("la marca de UTF-8 delante de un valor del formulario es una letra más: %j", async (mark) => {
  const body = `username=table&password=${mark}${encodeURIComponent(passwordOf("table"))}`;
  expect(await answerTo(loginWithBody(body, "application/x-www-form-urlencoded"))).toMatchObject({ status: 401 });
});

test("un ? dentro de un valor del formulario es una letra más", async () => {
  expect(await answerTo(loginWithBody("username=?table&password=?", "application/x-www-form-urlencoded"))).toMatchObject({ status: 401 });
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

const MOST_ATTEMPTS_PER_MINUTE = 30;
const SECONDS_TO_FILL_THE_LIMIT = 5;

async function waitForAMinuteWithRoom() {
  const second = (Date.now() / 1000) % 60;
  if (second > 60 - SECONDS_TO_FILL_THE_LIMIT) await new Promise((resolve) => setTimeout(resolve, (61 - second) * 1000));
}

const answerAfterReachingTheLimit = async (busyAddress: string, address: string) => {
  await waitForAMinuteWithRoom();
  const withoutFields = loginWithBody("", "application/x-www-form-urlencoded");
  for (let attempt = 1; attempt <= MOST_ATTEMPTS_PER_MINUTE; attempt++) expect((await answerTo(withoutFields, busyAddress)).status).toBe(422);
  return (await answerTo(withoutFields, address)).status;
};

test.each([
  ["con ceros delante", "2001:db8:a:1::5", "2001:0db8:000a:0001::9", 429],
  ["en mayúsculas", "2001:db8:ab:1::5", "2001:DB8:AB:1::9", 429],
  ["con un grupo de cuatro ceros", "2001:db8:b::5", "2001:db8:b:0000:1:2:3:4", 429],
  ["con un cero detrás: es otra conexión", "2001:db8:c:1::5", "2001:db8:c:10::5", 422],
])("tras llenar el tope, una dirección IPv6 escrita %s", async (_, busyAddress, address, status) => {
  expect(await answerAfterReachingTheLimit(busyAddress, address)).toBe(status);
});
