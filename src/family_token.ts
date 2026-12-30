import type { Call } from "./api";
import { SIGNATURE } from "./google_keys";
import { invalidToken, requireNotExpired, requirePast } from "./tokens";

declare global {
  interface Env {
    FIREBASE_PROJECT_ID?: string;
  }
}

type Claims = Record<string, unknown>;

const LONGEST_IDENTIFIER = 128;
const BASE64_OF_A_TOKEN = /^[\w-]+$/;

function readClaims(part: string): Claims | null {
  try {
    const claims: unknown = JSON.parse(Buffer.from(part, "base64url").toString());
    return typeof claims === "object" && claims !== null ? (claims as Claims) : null;
  } catch {
    return null;
  }
}

export function findGoogleKeyName(token: string) {
  const { alg, kid } = readClaims(token.split(".")[0]!) ?? {};
  return alg === "RS256" && typeof kid === "string" && kid !== "" ? kid : null;
}

async function readSignedClaims(token: string, keyName: string, { googleKeys }: Call) {
  const [header, payload, signature, ...others] = token.split(".");
  if (payload === undefined || signature === undefined || others.length || !BASE64_OF_A_TOKEN.test(signature)) throw invalidToken();
  const key = await googleKeys.find(keyName);
  if (!key || !(await crypto.subtle.verify(SIGNATURE, key, Buffer.from(signature, "base64url"), Buffer.from(`${header}.${payload}`)))) throw invalidToken();
  const claims = readClaims(payload);
  if (!claims) throw invalidToken();
  return claims;
}

export async function readFamilyToken(token: string, keyName: string, call: Call) {
  const project = call.env.FIREBASE_PROJECT_ID;
  if (!project) throw invalidToken();
  const { exp, iat, auth_time, aud, iss, sub, email, email_verified, name } = await readSignedClaims(token, keyName, call);
  if (typeof exp !== "number" || typeof iat !== "number" || typeof auth_time !== "number") throw invalidToken();
  requirePast(iat);
  requireNotExpired(exp);
  requirePast(auth_time);
  if (aud !== project || iss !== `https://securetoken.google.com/${project}`) throw invalidToken();
  if (typeof sub !== "string" || sub === "" || [...sub].length > LONGEST_IDENTIFIER) throw invalidToken();
  return { sub, email, email_verified, name };
}
