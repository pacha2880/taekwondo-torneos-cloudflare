import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const routes = JSON.parse(readFileSync("contract/routes.json", "utf8")).map(({ operation }) => operation);
const [folder, ...rest] = process.argv.slice(2);
const playAll = rest.includes("--all");
const requested = rest.filter((argument) => argument !== "--all");
const unknown = requested.filter((name) => !routes.includes(name));
if (unknown.length) {
  console.error(`No existe en el contrato: ${unknown.join(", ")}`);
  process.exit(1);
}

const { status } = spawnSync("npx", ["vitest", "run", "--dir", folder, ...(folder === "judge" ? ["--bail", "1"] : [])], {
  stdio: "inherit",
  env: { ...process.env, JUDGED_OPERATIONS: requested.join(","), GAMES_TO_PLAY: playAll ? "all" : "100" },
});
process.exit(status ?? 1);
