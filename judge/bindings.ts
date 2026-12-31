import { env } from "cloudflare:workers";
import type { IdToken } from "./google_keys";
import { claimsOf, tokenOf } from "./tokens";

export type Bindings = Env & { SECRET_KEY: string; JUDGED_OPERATIONS: string; GAMES_TO_PLAY: string; GAMES_PART: string; GAMES: Fetcher };

export async function sentBy(who: string | null, now: string, idToken?: IdToken) {
  return who && `Bearer ${await tokenOf(who, now, (env as Bindings).SECRET_KEY, idToken)}`;
}

const WITHOUT_BODY = [204, 304, 307];

export const readBody = (status: number, text: string): unknown => (WITHOUT_BODY.includes(status) && text === "" ? null : JSON.parse(text));

export async function withReadableToken(body: unknown, now: string) {
  if (typeof body !== "object" || body === null || !("access_token" in body)) return body;
  return { ...body, access_token: await claimsOf(body.access_token, now, (env as Bindings).SECRET_KEY) };
}
