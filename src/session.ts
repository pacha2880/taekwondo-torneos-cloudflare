import { sign } from "hono/jwt";
import type { Role } from "./access";
import { shownRoles } from "./stored_values";

const TOKEN_SECONDS = 8 * 3600;

export type Identity = { roles: Role[]; team?: true };

export const ADMINISTRATOR: Identity = { roles: ["ADMIN"] };

export async function openSession(username: string, identity: Identity, { SECRET_KEY }: Env) {
  const roles = shownRoles(identity.roles);
  const issuedAt = Math.floor(Date.now() / 1000);
  const claims = { ...identity, sub: username, roles, iat: issuedAt, exp: issuedAt + TOKEN_SECONDS };
  return { access_token: await sign(claims, SECRET_KEY, "HS256"), token_type: "bearer", expires_in: TOKEN_SECONDS, roles };
}
