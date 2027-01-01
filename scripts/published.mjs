import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

const ATTEMPTS = 60;
const LONGEST_ANSWER_MILLISECONDS = 10_000;
const CONTRACT = "/openapi.json";
const HOME = "/";
const DOCS = [HOME, "/docs", "/redoc", CONTRACT];

const written = readdirSync("src/operations").map((file) => basename(file, ".ts"));
const publishedRoutes = JSON.parse(readFileSync("contract/routes.json", "utf8")).filter(({ operation }) => written.includes(operation));

async function findFailure(address, { operation, method, path }) {
  const url = address + path.replace(/\{\w+\}/g, "1");
  try {
    const { status } = await fetch(url, { method, signal: AbortSignal.timeout(LONGEST_ANSWER_MILLISECONDS) });
    return status >= 500 ? [`${operation} responde ${status}`] : [];
  } catch (error) {
    return [`${operation} no responde: ${error.cause?.message ?? error.message}`];
  }
}

async function findDocsFailure(address, path, version) {
  try {
    const response = await fetch(address + path, { redirect: "manual", signal: AbortSignal.timeout(LONGEST_ANSWER_MILLISECONDS) });
    const expected = path === HOME ? 307 : 200;
    if (response.status !== expected) return [`${path} responde ${response.status}`];
    if (path !== CONTRACT) return [];
    const { info } = await response.json();
    return info.version === version ? [] : [`${path} dice la versión ${info.version} y no la ${version}`];
  } catch (error) {
    return [`${path} no responde: ${error.cause?.message ?? error.message}`];
  }
}

async function findOldVersion(address, version) {
  try {
    const answer = await fetch(`${address}/health`, { signal: AbortSignal.timeout(LONGEST_ANSWER_MILLISECONDS) }).then((response) => response.json());
    return answer.version === version ? [] : [`/health dice la versión ${answer.version} y no la ${version}`];
  } catch (error) {
    return [`/health no dice la versión: ${error.message}`];
  }
}

export async function checkPublished(address, version) {
  let failures = [];
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    failures = (await Promise.all([findOldVersion(address, version), ...DOCS.map((path) => findDocsFailure(address, path, version)), ...publishedRoutes.map((route) => findFailure(address, route))])).flat();
    if (!failures.length) return [...DOCS, ...publishedRoutes.map(({ operation }) => operation)];
    if (attempt < ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error(`Se publicó, pero en ${address} hay direcciones que fallan:\n${failures.join("\n")}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(await checkPublished(process.argv[2], process.argv[3]));
