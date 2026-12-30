import type { Context } from "hono";
import { sign } from "hono/jwt";
import { findActiveTeamUser, readTeamRoles, type Role } from "../access";
import type { Call, Operation } from "../api";
import { isSamePassword, PASSWORD_OF_NOBODY } from "../passwords";
import { Problem } from "../problems";
import { shownRoles } from "../stored_values";
import { decodeKeepingFirstMark, MISSING_FIELD, NOT_A_TEXT, Refusal } from "../validation";

const TOKEN_SECONDS = 8 * 3600;
const IPV6_GROUPS = 8;
const IPV6_GROUPS_OF_ONE_CONNECTION = 4;
const URL_ENCODED_CONTENT = /^application\/x-www-form-urlencoded\s*(;|$)/i;
const MULTIPART_CONTENT = /^multipart\/form-data\s*(;|$)/i;
const BOUNDARY = /;\s*boundary=(?:"([^"]*)"|([^;\s]*))/i;
const UNQUOTED_FIELD_NAME = /^(content-disposition: *form-data; *name=)([^\s";]+)/im;
const BLANK_LINE = /\n\r?\n/;
const LINE_BREAK = /\r\n?|\n/;
const MOST_HEADERS_PER_FIELD = 8;

const readUrlEncodedKeepingFirstCharacter = (body: ArrayBuffer) => new URLSearchParams(`&${decodeKeepingFirstMark(body)}`);

const splitGroups = (part: string) => (part === "" ? [] : part.split(":"));

const canonicalGroup = (group: string) => group.toLowerCase().replace(/^0+(?=.)/, "");

function connectionOf(address: string) {
  if (!address.includes(":")) return address;
  const [start = "", end = ""] = address.split("::");
  const first = splitGroups(start);
  const last = splitGroups(end);
  const omitted = Array<string>(IPV6_GROUPS - first.length - last.length).fill("0");
  return [...first, ...omitted, ...last].slice(0, IPV6_GROUPS_OF_ONE_CONNECTION).map(canonicalGroup).join(":");
}

async function countAttempt({ http, env }: Call) {
  const address = http.req.header("CF-Connecting-IP");
  if (!address) return;
  const { success } = await env.LOGIN_LIMIT.limit({ key: connectionOf(address) });
  if (!success) throw new Problem(429, "Demasiados intentos. Espera un minuto y vuelve a probar");
}

const unreadableForm = () => new Problem(400, "No se pudo leer el formulario");

function quoteFieldName(part: string) {
  const headersEnd = part.search(BLANK_LINE);
  if (headersEnd < 0) return part;
  const headers = part.slice(0, headersEnd);
  if (headers.split(LINE_BREAK).length - 1 > MOST_HEADERS_PER_FIELD) throw unreadableForm();
  return headers.replace(UNQUOTED_FIELD_NAME, '$1"$2"') + part.slice(headersEnd);
}

function quoteFieldNames(body: ArrayBuffer, boundary: string) {
  const delimiter = `\n--${boundary}`;
  const parts = `\n${Buffer.from(body).toString("latin1")}`.split(delimiter);
  return Buffer.from(parts.map(quoteFieldName).join(delimiter).slice(1), "latin1");
}

async function readForm(http: Context): Promise<FormData | URLSearchParams> {
  const contentType = http.req.header("Content-Type") ?? "";
  if (URL_ENCODED_CONTENT.test(contentType)) return readUrlEncodedKeepingFirstCharacter(await http.req.arrayBuffer());
  if (!MULTIPART_CONTENT.test(contentType)) return new URLSearchParams();
  const body = await http.req.arrayBuffer();
  const [declared, quoted, unquoted] = BOUNDARY.exec(contentType) ?? [];
  if (!body.byteLength && declared) return new URLSearchParams();
  try {
    return await new Response(quoteFieldNames(body, quoted ?? unquoted ?? ""), { headers: { "Content-Type": contentType } }).formData();
  } catch (error) {
    if (error instanceof TypeError) throw unreadableForm();
    throw error;
  }
}

function readText(form: FormData | URLSearchParams, name: string) {
  const sent = form.getAll(name).at(-1);
  if (sent === undefined || sent === "") return MISSING_FIELD;
  return typeof sent === "string" ? sent : NOT_A_TEXT;
}

async function readCredentials(http: Context) {
  const form = await readForm(http);
  const username = readText(form, "username");
  const password = readText(form, "password");
  if (username instanceof Refusal || password instanceof Refusal)
    throw new Problem(
      422,
      Object.entries({ username, password }).flatMap(([name, value]) => (value instanceof Refusal ? [{ ...value, loc: ["body", name], input: null }] : [])),
    );
  return { username, password };
}

function findRoles({ storage: { sql }, env }: Call, username: string, password: string): { roles: Role[]; team?: true } | null {
  const isAdministrator = username === env.ADMIN_USERNAME;
  if (isAdministrator && password === env.ADMIN_PASSWORD) return { roles: ["ADMIN"] };
  const user = isAdministrator ? undefined : findActiveTeamUser(sql, username);
  const isRight = isSamePassword(password, user?.password_hash ?? PASSWORD_OF_NOBODY);
  return user && isRight ? { roles: readTeamRoles(sql, user.id), team: true } : null;
}

export const login: Operation = async (call) => {
  const { http, env } = call;
  await countAttempt(call);
  const { username, password } = await readCredentials(http);
  const found = findRoles(call, username, password);
  if (!found) throw new Problem(401, "Usuario o contraseña incorrectos");

  const roles = shownRoles(found.roles);
  const issuedAt = Math.floor(Date.now() / 1000);
  const claims = { ...found, sub: username, roles, iat: issuedAt, exp: issuedAt + TOKEN_SECONDS };
  return http.json({ access_token: await sign(claims, env.SECRET_KEY, "HS256"), token_type: "bearer", expires_in: TOKEN_SECONDS, roles });
};
