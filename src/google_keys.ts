import type { LiveBoards } from "./live_boards";
import { Problem } from "./problems";

type GoogleKey = JsonWebKey & { kid: string };
type DownloadedKeys = { askedAt: number; keys: GoogleKey[] };
type UsableKeys = { askedAt: number; keyByName: Map<string, CryptoKey> };

const ADDRESS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const STORED_AS = "google_keys";
const LONGEST_ANSWER_MILLISECONDS = 3000;
const MILLISECONDS_THEY_ARE_VALID = 3_600_000;
const MILLISECONDS_BETWEEN_DOWNLOADS = 60_000;

export const SIGNATURE = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };

async function readUsableKey(key: GoogleKey) {
  if (typeof key.kid !== "string") throw new Error("Llegó una clave sin nombre");
  return [key.kid, await crypto.subtle.importKey("jwk", key, SIGNATURE, false, ["verify"])] as const;
}

const readUsableKeys = async ({ askedAt, keys }: DownloadedKeys): Promise<UsableKeys> => ({ askedAt, keyByName: new Map(await Promise.all(keys.map(readUsableKey))) });

async function download(): Promise<GoogleKey[]> {
  const response = await fetch(ADDRESS, { redirect: "manual", signal: AbortSignal.timeout(LONGEST_ANSWER_MILLISECONDS) });
  if (response.status !== 200) throw new Error(`Google respondió ${response.status}`);
  const { keys } = await response.json<{ keys: GoogleKey[] }>();
  if (!keys.length) throw new Error("La lista llegó vacía");
  return keys;
}

async function downloadUsableKeys(askedAt: number) {
  try {
    const downloaded = { askedAt, keys: await download() };
    return { downloaded, usable: await readUsableKeys(downloaded) };
  } catch (error) {
    console.error(`No se pudieron bajar las claves de Google: ${(error as Error).message}`);
    return null;
  }
}

export class GoogleKeys {
  readonly #storage: DurableObjectStorage;
  readonly #liveBoards: LiveBoards;
  #reading: Promise<void> | undefined;
  #renewing: Promise<void> | undefined;
  #usable: UsableKeys | undefined;
  #lastAskedAt = -Infinity;
  #hasLastFailed = false;

  constructor(storage: DurableObjectStorage, liveBoards: LiveBoards) {
    this.#storage = storage;
    this.#liveBoards = liveBoards;
  }

  async #readSaved() {
    const saved = this.#storage.kv.get<DownloadedKeys>(STORED_AS);
    if (!saved) return;
    this.#usable = await readUsableKeys(saved);
    this.#lastAskedAt = saved.askedAt;
  }

  async #renew() {
    this.#lastAskedAt = Date.now();
    this.#hasLastFailed = true;
    const renewed = await downloadUsableKeys(this.#lastAskedAt);
    if (!renewed) return;
    this.#liveBoards.saveWhatIsNotShown(() => this.#storage.kv.put(STORED_AS, renewed.downloaded));
    this.#usable = renewed.usable;
    this.#hasLastFailed = false;
  }

  #findValid(name: string) {
    if (!this.#usable || Date.now() - this.#usable.askedAt >= MILLISECONDS_THEY_ARE_VALID) return undefined;
    return this.#usable.keyByName.get(name);
  }

  async find(name: string) {
    await (this.#reading ??= this.#readSaved());
    const valid = this.#findValid(name);
    if (valid) return valid;
    if (!this.#renewing && Date.now() - this.#lastAskedAt >= MILLISECONDS_BETWEEN_DOWNLOADS)
      this.#renewing = this.#renew().finally(() => {
        this.#renewing = undefined;
      });
    await this.#renewing;
    const renewed = this.#findValid(name);
    if (!renewed && this.#hasLastFailed) throw new Problem(503, "No se pudo verificar la sesión; intenta de nuevo");
    return renewed;
  }
}
