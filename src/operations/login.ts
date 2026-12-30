import type { Context } from "hono";
import { sign } from "hono/jwt";
import { findActiveTeamUser, readTeamRoles, type Role } from "../access";
import type { Call, Operation } from "../api";
import { isSamePassword, PASSWORD_OF_NOBODY } from "../passwords";
import { Problem } from "../problems";
import { readBytes } from "../request_body";
import { shownRoles } from "../stored_values";
import { decodeKeepingFirstMark, MISSING_FIELD, NOT_A_TEXT, Refusal } from "../validation";

const TOKEN_SECONDS = 8 * 3600;
const IPV6_GROUPS = 8;
const IPV6_GROUPS_OF_ONE_CONNECTION = 4;
const URL_ENCODED_CONTENT = /^application\/x-www-form-urlencoded\s*(;|$)/i;
const MULTIPART_CONTENT = /^multipart\/form-data\s*(;|$)/i;
const BOUNDARY = /;\s*boundary=(?:"([^"]*)"|([^;\s]*))/i;
const LONGEST_BOUNDARY = 256;
const LONGEST_FIELD_HEADERS = 8 * 4224;
const END_OF_BOUNDARY_LINE = /^[ \t]*\r?\n/;
const BLANK_LINE = /\r?\n\r?\n/;
const FIELD_HEADER = /^content-disposition:[ \t]*form-data(.*)$/im;
const FIELD_PARAMETER = /;[ \t]*([\w*]+)=(?:"([^"]*)"|([^;\s]*))/g;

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

const readFieldParameters = (headers: string) =>
  new Map([...(FIELD_HEADER.exec(headers)?.[1] ?? "").matchAll(FIELD_PARAMETER)].map(([, name, quoted, unquoted]) => [name!.toLowerCase(), quoted ?? unquoted ?? ""]));

function readField(section: string) {
  const headersEnd = BLANK_LINE.exec(section);
  if (!END_OF_BOUNDARY_LINE.test(section) || !headersEnd || headersEnd.index > LONGEST_FIELD_HEADERS) throw unreadableForm();
  const parameters = readFieldParameters(section.slice(0, headersEnd.index));
  const name = parameters.get("name");
  if (name === undefined) throw unreadableForm();
  const value = Buffer.from(section.slice(headersEnd.index + headersEnd[0].length).replace(/\r$/, ""), "latin1");
  return { name, value: parameters.has("filename") ? new Blob([value]) : value.toString() };
}

function readMultipart(body: ArrayBuffer, boundary: string) {
  const form = new FormData();
  if (!body.byteLength) return form;
  const [, ...sections] = `\n${Buffer.from(body).toString("latin1")}`.split(`\n--${boundary}`);
  const end = sections.findIndex((section) => section.startsWith("--"));
  if (end < 0) throw unreadableForm();
  for (const section of sections.slice(0, end)) {
    const { name, value } = readField(section);
    form.append(name, value as string);
  }
  return form;
}

async function readForm(http: Context): Promise<FormData | URLSearchParams> {
  const contentType = http.req.header("Content-Type") ?? "";
  if (URL_ENCODED_CONTENT.test(contentType)) return readUrlEncodedKeepingFirstCharacter(await readBytes(http));
  if (!MULTIPART_CONTENT.test(contentType)) return new URLSearchParams();
  const [, quoted, unquoted] = BOUNDARY.exec(contentType) ?? [];
  const boundary = quoted || unquoted;
  if (!boundary || boundary.length > LONGEST_BOUNDARY) throw unreadableForm();
  return readMultipart(await readBytes(http), boundary);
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
