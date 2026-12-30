import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const PROTECTED = ["rules/", "cases/", "judge/", "contract/", "src/schema.sql", "src/calculated_results.sql", "scripts/", "vitest.config.ts", ".github/"];
const PERMISSION = "cambia-reglas";
const NO_COMMIT = /^0+$/;

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const run = (command, ...options) => execFileSync(command, options, { encoding: "utf8" }).trim();
const to = event.pull_request?.head.sha ?? process.env.GITHUB_SHA;
const from = event.pull_request ? run("git", "merge-base", event.pull_request.base.sha, to) : (event.before ?? `${to}~1`);

if (NO_COMMIT.test(from)) {
  console.log("Primer envío del repo: no hay con qué comparar.");
  process.exit(0);
}
const changed = run("git", "diff", "--name-only", "--no-renames", "-z", from, to).split("\0").filter((file) => PROTECTED.some((path) => file.startsWith(path)));
if (!changed.length) {
  console.log("No se tocaron reglas, casos ni juez.");
  process.exit(0);
}
const labels = event.pull_request
  ? event.pull_request.labels.map(({ name }) => name)
  : JSON.parse(run("gh", "api", `repos/${process.env.GITHUB_REPOSITORY}/commits/${to}/pulls`)).flatMap((pull) => pull.labels.map(({ name }) => name));
if (labels.includes(PERMISSION)) {
  console.log(`Cambio de reglas permitido por la etiqueta ${PERMISSION}:\n${changed.join("\n")}`);
  process.exit(0);
}
console.error(`Este cambio toca archivos que quien implementa no puede tocar:\n${changed.join("\n")}\nSi las reglas tienen que cambiar, va en un PR con la etiqueta ${PERMISSION}. AGENTS.md dice cuándo se puede poner.`);
process.exit(1);
