import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

const GAMES = join(import.meta.dirname, "judge", "games");

function recordedGames(request: Request) {
  const name = new URL(request.url).pathname.slice(1);
  if (name === "") return Response.json(readdirSync(GAMES).filter((file) => file.endsWith(".json.gz")).sort());
  return new Response(gunzipSync(readFileSync(join(GAMES, name))));
}

process.env.SECRET_KEY = "clave-del-juez-solo-para-comparar-0123456789";
process.env.ADMIN_PASSWORD = "clave-del-administrador-del-juez";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        bindings: {
          JUDGED_OPERATIONS: process.env.JUDGED_OPERATIONS ?? "",
          GAMES_TO_PLAY: process.env.GAMES_TO_PLAY ?? "100",
          FIREBASE_PROJECT_ID: "torneos-inventados",
          GAMES_PART: process.env.GAMES_PART ?? "1/1",
        },
        serviceBindings: { GAMES: recordedGames },
        assets: { directory: "./public", binding: "ASSETS" },
      },
    }),
  ],
  test: { testTimeout: 1_800_000 },
});
