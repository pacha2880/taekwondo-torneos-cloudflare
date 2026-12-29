import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const WORKER_DOES_NOT_EXIST = /\b10007\b|Worker "[^"]+" not found\./;
const HEALTH_ATTEMPTS = 10;
const { CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID } = process.env;

if (!CLOUDFLARE_API_TOKEN || !CLOUDFLARE_ACCOUNT_ID) {
  console.log("::warning::No se publicó: faltan los secretos CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID. Los pasos están en README.md.");
  process.exit(0);
}

const wrangler = (...options) => spawnSync("npx", ["wrangler", ...options], { encoding: "utf8" });

function needsSecretKey() {
  const { status, stdout, stderr } = wrangler("secret", "list", "--format", "json");
  if (status === 0) return !JSON.parse(stdout).some(({ name }) => name === "SECRET_KEY");
  if (WORKER_DOES_NOT_EXIST.test(stdout + stderr)) return true;
  throw new Error(`No se pudo saber si SECRET_KEY ya existe, y crear otra cerraría todas las sesiones:\n${stderr || stdout}`);
}

const options = ["deploy"];
if (needsSecretKey()) {
  const file = join(mkdtempSync(join(tmpdir(), "secrets-")), "secrets.json");
  writeFileSync(file, JSON.stringify({ SECRET_KEY: randomBytes(32).toString("hex") }), { mode: 0o600 });
  options.push("--secrets-file", file);
}

const deployed = wrangler(...options);
console.log(deployed.stdout, deployed.stderr);
if (deployed.status !== 0) process.exit(1);

const [address] = deployed.stdout.match(/https:\/\/\S+\.workers\.dev/) ?? [];
if (!address) throw new Error("Se publicó, pero wrangler no mostró la dirección para comprobarla");
for (let attempt = 1; attempt <= HEALTH_ATTEMPTS; attempt++) {
  const response = await fetch(`${address}/health`).catch(() => null);
  if (response?.ok) {
    console.log(`::notice::Publicado y respondiendo en ${address}`);
    process.exit(0);
  }
  await new Promise((resolve) => setTimeout(resolve, 3000));
}
throw new Error(`Se publicó, pero ${address}/health no responde bien`);
