import { verify } from "hono/jwt";
import type { Call } from "./api";
import { findGoogleKeyName, readFamilyToken } from "./family_token";
import { Problem } from "./problems";
import { invalidToken, requireNotExpired, requirePast } from "./tokens";

export const ROLES = ["ADMIN", "CONTROL_TABLE", "INSPECTOR", "WEIGH_IN", "AWARDS"] as const;
export type Role = (typeof ROLES)[number];
export type Requester = { username: string; roles: Role[] };

const A_FAMILY = "family";

const forbidden = () => new Problem(403, "No tienes permiso para esta acción");

export const isAdministrator = (requester: Requester | null) => requester !== null && requester.roles.includes("ADMIN");

function readSentToken({ http }: Call) {
  const bearer = /^bearer(?: +(.*))?$/i.exec(http.req.header("Authorization") ?? "");
  return bearer && (bearer[1] ?? "");
}

export function requireSentToken(call: Call) {
  const token = readSentToken(call);
  if (token === null) throw new Problem(401, "No autenticado: falta el token de acceso");
  return token;
}

async function readSignedClaims(token: string, secretKey: string) {
  try {
    return await verify(token, secretKey, { alg: "HS256", exp: false, iat: false, nbf: false });
  } catch (error) {
    if (error instanceof Error && error.name.startsWith("Jwt")) throw invalidToken();
    throw error;
  }
}

export async function readIdentity(token: string, secretKey: string) {
  const { sub, exp, iat, team } = await readSignedClaims(token, secretKey);
  if (typeof sub !== "string" || typeof exp !== "number") throw invalidToken();
  if (typeof iat === "number") requirePast(iat);
  requireNotExpired(exp);
  return { username: sub, isFromTeam: team === true };
}

export const findActiveTeamUser = (sql: SqlStorage, username: string) =>
  sql.exec<{ id: number; password_hash: string }>("SELECT id, password_hash FROM team_users WHERE username = ? AND is_active = 1", username).toArray()[0];

export const readTeamRoles = (sql: SqlStorage, userId: number) =>
  sql.exec<{ role: Role }>("SELECT role FROM team_user_roles WHERE user_id = ?", userId).toArray().map(({ role }) => role);

async function identifyTeam(token: string, { storage: { sql }, env }: Call): Promise<Requester> {
  const { username, isFromTeam } = await readIdentity(token, env.SECRET_KEY);
  if (!isFromTeam && username === env.ADMIN_USERNAME) return { username, roles: ["ADMIN"] };
  const user = findActiveTeamUser(sql, username);
  if (!user) throw invalidToken();
  return { username, roles: readTeamRoles(sql, user.id) };
}

async function identify(token: string, call: Call): Promise<Requester | typeof A_FAMILY> {
  const googleKeyName = findGoogleKeyName(token);
  if (googleKeyName === null) return identifyTeam(token, call);
  await readFamilyToken(token, googleKeyName, call);
  return A_FAMILY;
}

export async function identifyIfTokenSent(call: Call): Promise<Requester | null> {
  const token = readSentToken(call);
  const sender = token === null ? null : await identify(token, call);
  return sender === A_FAMILY ? null : sender;
}

export async function requireRequester(call: Call): Promise<Requester> {
  const sender = await identify(requireSentToken(call), call);
  if (sender === A_FAMILY) throw forbidden();
  return sender;
}

export async function requireRole(call: Call, ...allowed: Role[]): Promise<Requester> {
  const requester = await requireRequester(call);
  if (!allowed.some((role) => requester.roles.includes(role)) && !isAdministrator(requester)) throw forbidden();
  return requester;
}

export const canSeeTournament = (status: string, requester: Requester | null) => status !== "DRAFT" || isAdministrator(requester);
