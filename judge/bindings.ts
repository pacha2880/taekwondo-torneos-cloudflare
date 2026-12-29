import { env } from "cloudflare:workers";
import { tokenOf } from "./tokens";

export type Bindings = Env & { SECRET_KEY: string; JUDGED_OPERATIONS: string; GAMES_TO_PLAY: string; GAMES: Fetcher };

export async function sentBy(who: string | null, now: string) {
  return who && `Bearer ${await tokenOf(who, now, (env as Bindings).SECRET_KEY)}`;
}
