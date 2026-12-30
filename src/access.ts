import { verify } from "hono/jwt";
import type { Call } from "./api";
import { Problem } from "./problems";

export const ROLES = ["ADMIN", "CONTROL_TABLE", "INSPECTOR", "WEIGH_IN", "AWARDS"] as const;
export type Role = (typeof ROLES)[number];
export type Requester = { username: string; roles: Role[] };

const ACCEPTED_CLOCK_DIFFERENCE_SECONDS = 30;

const invalidToken = () => new Problem(401, "Token inválido");

export const isAdministrator = (requester: Requester | null) => requester !== null && requester.roles.includes("ADMIN");

function readSentToken({ http }: Call) {
  const bearer = /^bearer(?: +(.*))?$/i.exec(http.req.header("Authorization") ?? "");
  return bearer && (bearer[1] ?? "");
}

async function readSignedClaims(token: string, secretKey: string) {
  try {
    return await verify(token, secretKey, { alg: "HS256", exp: false, iat: false, nbf: false });
  } catch (error) {
    if (error instanceof Error && error.name.startsWith("Jwt")) throw invalidToken();
    throw error;
  }
}

async function readIdentity(token: string, secretKey: string) {
  const { sub, exp, iat, team } = await readSignedClaims(token, secretKey);
  const now = Date.now() / 1000;
  if (typeof sub !== "string" || typeof exp !== "number") throw invalidToken();
  if (typeof iat === "number" && iat > now + ACCEPTED_CLOCK_DIFFERENCE_SECONDS) throw invalidToken();
  if (exp <= now - ACCEPTED_CLOCK_DIFFERENCE_SECONDS) throw new Problem(401, "El token venció; inicia sesión de nuevo");
  return { username: sub, isFromTeam: team === true };
}

export const findActiveTeamUser = (sql: SqlStorage, username: string) =>
  sql.exec<{ id: number; password_hash: string }>("SELECT id, password_hash FROM team_users WHERE username = ? AND is_active = 1", username).toArray()[0];

export const readTeamRoles = (sql: SqlStorage, userId: number) =>
  sql.exec<{ role: Role }>("SELECT role FROM team_user_roles WHERE user_id = ?", userId).toArray().map(({ role }) => role);

async function identify(token: string, { storage: { sql }, env }: Call): Promise<Requester> {
  const { username, isFromTeam } = await readIdentity(token, env.SECRET_KEY);
  if (!isFromTeam && username === env.ADMIN_USERNAME) return { username, roles: ["ADMIN"] };
  const user = findActiveTeamUser(sql, username);
  if (!user) throw invalidToken();
  return { username, roles: readTeamRoles(sql, user.id) };
}

export async function identifyIfTokenSent(call: Call): Promise<Requester | null> {
  const token = readSentToken(call);
  return token === null ? null : identify(token, call);
}

export async function requireRequester(call: Call): Promise<Requester> {
  const requester = await identifyIfTokenSent(call);
  if (!requester) throw new Problem(401, "No autenticado: falta el token de acceso");
  return requester;
}

export async function requireRole(call: Call, ...allowed: Role[]): Promise<Requester> {
  const requester = await requireRequester(call);
  if (!allowed.some((role) => requester.roles.includes(role)) && !isAdministrator(requester)) throw new Problem(403, "No tienes permiso para esta acción");
  return requester;
}

export const canSeeTournament = (status: string, requester: Requester | null) => status !== "DRAFT" || isAdministrator(requester);
