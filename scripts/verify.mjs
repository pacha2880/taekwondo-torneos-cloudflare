import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { cases } from "../cases/index.ts";
import { operationsOf } from "../cases/scene.ts";

const CASE_ID = /^[a-z]+-\d{2}$/;
const GAMES_PART = /^--part=[1-9]\d*\/[1-9]\d*$/;
const routes = JSON.parse(readFileSync("contract/routes.json", "utf8")).map(({ operation }) => operation);
const [folder, ...rest] = process.argv.slice(2);
const gamesOfEachKind = rest.includes("--all") ? "all" : rest.includes("--smoke") ? "1" : "100";
const part = rest.find((argument) => GAMES_PART.test(argument));
const caseIds = rest.filter((argument) => CASE_ID.test(argument));
const operationsOfCase = (id) => {
  const example = cases.find((candidate) => candidate.id === id);
  return example ? operationsOf(example) : [id];
};
const requested = [...new Set(rest.filter((argument) => !["--all", "--smoke", part].includes(argument)).flatMap((argument) => (caseIds.includes(argument) ? operationsOfCase(argument) : [argument])))];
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
  env: { ...process.env, JUDGED_OPERATIONS: requested.join(","), GAMES_TO_PLAY: gamesOfEachKind, GAMES_PART: part?.replace("--part=", "") ?? "1/1" },
});
if (error) throw error;
process.exit(status ?? 1);
