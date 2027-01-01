import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { seedDemoData } from "./seed_demo.mjs";

const LOCAL_ADDRESS = "http://localhost:8787";
const LOCAL_KEY = "solo-en-esta-computadora";
const PUBLISHED_ADDRESS = "https://taekwondo-torneos.pacha2881.workers.dev";
const RESET_PATH = "/reset-data";
const SECRET_NAME = "RESET_KEY";
const WITH_DEMO_DATA = "con datos de prueba";
const EMPTY = "vacía";
const ONLY_LOOK = "solo mirar";
const CONFIRMATION = "BORRAR";
const ATTEMPTS = 60;
const ATTEMPTS_TO_DELETE_THE_KEY = 5;
const EQUAL_ANSWERS_IN_A_ROW = 3;
const MILLISECONDS_BETWEEN_ATTEMPTS = 2000;
const LONGEST_ANSWER_MILLISECONDS = 30_000;
const OPEN = 200;
const CLOSED = 404;

const keyFile = () => join(process.env.RUNNER_TEMP, "reset_key");

async function send(address, credential, method, path, body) {
  const response = await fetch(address + path, {
    method,
    headers: { Authorization: `Bearer ${credential}`, ...(body && { "Content-Type": "application/json" }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(LONGEST_ANSWER_MILLISECONDS),
  });
  if (!response.ok) throw new Error(`${method} ${path} respondió ${response.status}: ${await response.text()}`);
  return response.json();
}

function runWrangler(options, input) {
  const { status, stdout, stderr } = spawnSync("npx", ["wrangler", ...options], { encoding: "utf8", input });
  if (status !== 0) throw new Error(`Falló wrangler ${options.join(" ")}:\n${stderr || stdout}`);
  return stdout;
}

const waitBetweenAttempts = () => new Promise((resolve) => setTimeout(resolve, MILLISECONDS_BETWEEN_ATTEMPTS));

const readDoor = (key) =>
  fetch(PUBLISHED_ADDRESS + RESET_PATH, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(LONGEST_ANSWER_MILLISECONDS) }).then(
    ({ status }) => status,
    () => null,
  );

async function waitForDoor(key, expected) {
  let inARow = 0;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    inARow = (await readDoor(key)) === expected ? inARow + 1 : 0;
    if (inARow === EQUAL_ANSWERS_IN_A_ROW) return;
    await waitBetweenAttempts();
  }
  throw new Error(`La ruta para reiniciar no llegó a responder ${expected}`);
}

const describeRows = (rows) => {
  const stored = Object.entries(rows).filter(([, count]) => count > 0);
  return stored.length ? stored.map(([table, count]) => `${table} ${count}`).join(", ") : "nada";
};

async function resetData(address, key, hasDemoData) {
  const { access_token } = await send(address, key, "POST", RESET_PATH);
  console.log("La base quedó vacía.");
  if (hasDemoData) await seedDemoData((...request) => send(address, access_token, ...request), Date.now(), (name) => console.log(`Cargado: ${name}`));
  const tournaments = await send(address, access_token, "GET", "/api/v1/tournaments");
  return `Quedaron ${tournaments.length} torneos. Guardado: ${describeRows(await send(address, key, "GET", RESET_PATH))}.`;
}

async function resetLocal() {
  console.log(await resetData(LOCAL_ADDRESS, LOCAL_KEY, true));
}

function requirePermission(choice, confirmation) {
  if (![WITH_DEMO_DATA, EMPTY, ONLY_LOOK].includes(choice)) throw new Error(`No existe la opción «${choice}».`);
  if (choice !== ONLY_LOOK && confirmation !== CONFIRMATION) throw new Error(`No se borró nada: falta escribir ${CONFIRMATION}.`);
  const { vars } = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
  if (vars.TEST_DATA !== "yes") throw new Error("No se borró nada: en wrangler.jsonc ya no está TEST_DATA, así que los datos son de verdad.");
}

async function resetPublished({ CHOICE, CONFIRMATION: confirmation }) {
  requirePermission(CHOICE, confirmation);
  const key = randomBytes(32).toString("hex");
  writeFileSync(keyFile(), key, { mode: 0o600 });
  runWrangler(["secret", "put", SECRET_NAME], key);
  await waitForDoor(key, OPEN);
  console.log(`::notice::Había: ${describeRows(await send(PUBLISHED_ADDRESS, key, "GET", RESET_PATH))}.`);
  if (CHOICE !== ONLY_LOOK) console.log(`::notice::${await resetData(PUBLISHED_ADDRESS, key, CHOICE === WITH_DEMO_DATA)}`);
}

function deleteKey() {
  const isStored = JSON.parse(runWrangler(["secret", "list", "--format", "json"])).some(({ name }) => name === SECRET_NAME);
  if (isStored) runWrangler(["secret", "delete", SECRET_NAME]);
}

async function deleteKeyInsisting(attemptsLeft = ATTEMPTS_TO_DELETE_THE_KEY) {
  try {
    deleteKey();
  } catch (error) {
    if (attemptsLeft === 1) throw error;
    console.log(`No se pudo borrar la clave, se intenta de nuevo: ${error.message}`);
    await waitBetweenAttempts();
    await deleteKeyInsisting(attemptsLeft - 1);
  }
}

async function closePublished() {
  await deleteKeyInsisting();
  if (!existsSync(keyFile())) return console.log("::notice::La ruta para reiniciar está cerrada: no hay ninguna clave.");
  await waitForDoor(readFileSync(keyFile(), "utf8"), CLOSED);
  console.log("::notice::La ruta para reiniciar está cerrada: responde 404.");
}

const actions = { local: resetLocal, published: () => resetPublished(process.env), close: closePublished };

try {
  await actions[process.argv[2]]();
} catch (error) {
  console.error(`${process.env.GITHUB_ACTIONS ? "::error::" : ""}${error.message}`, error.cause?.message ?? "");
  process.exitCode = 1;
}
