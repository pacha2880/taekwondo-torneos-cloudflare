import { sign, verify } from "hono/jwt";
import { FAMILY_USER, type IdToken, idTokenOf } from "./google_keys";

const EIGHT_HOURS = 8 * 3600;
const FIVE_MINUTES = 5 * 60;
const TEAM_USER = "team:";
const TEAM: Record<string, Record<string, unknown>> = {
  table: {},
  inspector: {},
  weigher: {},
  chief: {},
  inactive_table: {},
  unknown_user: {},
  admin_from_team: { sub: "admin" },
  inspector_claiming_admin: { sub: "inspector", roles: ["admin"] },
};

export async function tokenOf(who: string, now: string, secretKey: string, idToken?: IdToken): Promise<string> {
  if (who.startsWith(FAMILY_USER)) return idTokenOf(who.slice(FAMILY_USER.length), now, idToken);
  if (who === "garbage") return "esto-no-es-un-token";
  const issuedAt = Math.floor(Date.parse(now) / 1000);
  const claims: Record<string, unknown> = { sub: "admin", iat: issuedAt, exp: issuedAt + EIGHT_HOURS };
  if (who.startsWith(TEAM_USER)) Object.assign(claims, { sub: who.slice(TEAM_USER.length), team: true });
  if (who in TEAM) Object.assign(claims, { sub: who, team: true }, TEAM[who]);
  if (who === "expired") claims.exp = issuedAt - FIVE_MINUTES;
  if (who === "expired_20_seconds_ago") Object.assign(claims, { sub: "table", team: true, exp: issuedAt - 20 });
  if (who === "expired_40_seconds_ago") claims.exp = issuedAt - 40;
  if (who === "expired_with_foreign_signature") claims.exp = issuedAt - FIVE_MINUTES;
  if (who === "issued_5_minutes_from_now") claims.iat = issuedAt + FIVE_MINUTES;
  if (who === "without_expiry") delete claims.exp;
  return sign(claims, who.endsWith("foreign_signature") ? "otra-clave-que-no-es-la-del-servidor-123" : secretKey, "HS256");
}

export async function claimsOf(token: unknown, now: string, secretKey: string) {
  const { iat, exp, team = null, ...claims } = await verify(String(token), secretKey, { alg: "HS256", exp: false, iat: false, nbf: false });
  if (typeof iat !== "number" || typeof exp !== "number") throw new Error("iat y exp del token tienen que ser números");
  return { ...claims, team, starts: iat - Math.floor(Date.parse(now) / 1000), lasts: exp - iat };
}
