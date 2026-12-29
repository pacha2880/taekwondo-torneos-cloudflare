import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { cases } from "../cases/index.ts";

const CASE_ID = /^[a-z]+-\d{2}$/;
const routes = JSON.parse(readFileSync("contract/routes.json", "utf8")).map(({ operation }) => operation);
const [folder, ...rest] = process.argv.slice(2);
const playAll = rest.includes("--all");
const caseIds = rest.filter((argument) => CASE_ID.test(argument));
const operationOf = (id) => cases.find((example) => example.id === id)?.request.operation ?? id;
const requested = [...new Set(rest.filter((argument) => argument !== "--all").map((argument) => (caseIds.includes(argument) ? operationOf(argument) : argument)))];
const unknown = requested.filter((name) => !routes.includes(name));
if (unknown.length) {
  console.error(`No existe en el contrato: ${unknown.join(", ")}`);
  process.exit(1);
}

const options = ["node_modules/vitest/vitest.mjs", "run", "--dir", folder, "--reporter", "default"];
if (folder === "judge") options.push("--bail", "1");
if (caseIds.length) options.push("--testNamePattern", `^(${caseIds.join("|")})$`);

const { status, error } = spawnSync(process.execPath, options, {
  stdio: "inherit",
  env: { ...process.env, JUDGED_OPERATIONS: requested.join(","), GAMES_TO_PLAY: playAll ? "all" : "100" },
});
if (error) throw error;
process.exit(status ?? 1);
