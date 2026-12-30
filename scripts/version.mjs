import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export function readVersion() {
  const { version } = JSON.parse(readFileSync("package.json", "utf8"));
  const commits = execFileSync("git", ["rev-list", "--count", "HEAD"], { encoding: "utf8" }).trim();
  return `${version}.${commits}`;
}
