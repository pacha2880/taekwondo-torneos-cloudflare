import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkPublished } from "./published.mjs";
import { announceRelease } from "./release_notice.mjs";
import { readVersion } from "./version.mjs";

const WORKER_DOES_NOT_EXIST = /\b10007\b|Worker "[^"]+" not found\./;
const { CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, ALERTS_URL, ALERTS_KEY, BREVO_API_KEY, MAIL_FROM, ORGANIZER_EMAIL, FIREBASE_PROJECT_ID } = process.env;
const hasAlerts = Boolean(ALERTS_URL && ALERTS_KEY);
const hasEmails = Boolean(BREVO_API_KEY && MAIL_FROM);

if (!CLOUDFLARE_API_TOKEN || !CLOUDFLARE_ACCOUNT_ID) {
  console.log("::warning::No se publicó: faltan los secretos CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID. Los pasos están en OPERATIONS.md.");
  process.exit(0);
}

const version = readVersion();
const wrangler = (...options) => spawnSync("npx", ["wrangler", ...options], { encoding: "utf8", env: { ...process.env, VERSION: version } });

function needsSecretKey() {
  const { status, stdout, stderr } = wrangler("secret", "list", "--format", "json");
  if (status === 0) return !JSON.parse(stdout).some(({ name }) => name === "SECRET_KEY");
  if (WORKER_DOES_NOT_EXIST.test(stdout + stderr)) return true;
  throw new Error(`No se pudo saber si SECRET_KEY ya existe, y crear otra cerraría todas las sesiones:\n${stderr || stdout}`);
}

if (!hasAlerts) console.log("::warning::No hay alertas: faltan los secretos ALERTS_URL y ALERTS_KEY.");
if (!hasEmails && (BREVO_API_KEY || MAIL_FROM)) console.log(`::warning::No salen correos de cierre: falta el secreto ${BREVO_API_KEY ? "MAIL_FROM" : "BREVO_API_KEY"}. Van los dos o ninguno.`);
if (!FIREBASE_PROJECT_ID) console.log("::warning::Las familias no pueden entrar: falta el secreto FIREBASE_PROJECT_ID.");

const secrets = { ...(needsSecretKey() && { SECRET_KEY: randomBytes(32).toString("hex") }), ...(hasAlerts && { ALERTS_URL, ALERTS_KEY }), ...(hasEmails && { BREVO_API_KEY, MAIL_FROM }), ...(hasEmails && ORGANIZER_EMAIL && { ORGANIZER_EMAIL }), ...(FIREBASE_PROJECT_ID && { FIREBASE_PROJECT_ID }) };
const options = ["deploy", "--var", `VERSION:${version}`];
if (Object.keys(secrets).length) {
  const file = join(mkdtempSync(join(tmpdir(), "secrets-")), "secrets.json");
  writeFileSync(file, JSON.stringify(secrets), { mode: 0o600 });
  options.push("--secrets-file", file);
}

const deployed = wrangler(...options);
console.log(deployed.stdout, deployed.stderr);
if (deployed.status !== 0) process.exit(1);

const [address] = deployed.stdout.match(/https:\/\/\S+\.workers\.dev/) ?? [];
if (!address) throw new Error("Se publicó, pero wrangler no mostró la dirección para comprobarla");
const answering = await checkPublished(address, version);
console.log(`::notice::Publicada la versión ${version} en ${address}. Responden: ${answering.join(", ")}`);
if (hasAlerts) console.log(await announceRelease(process.env, version));
