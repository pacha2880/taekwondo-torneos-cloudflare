const ADDRESS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const RSA = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
const USUAL_KEY = "clave-1";
const BROKEN_KEY = { kid: "clave-rota", kty: "RSA" };
const SLOW_ANSWER_MILLISECONDS = 3500;
const realSetTimeout = setTimeout;
const realClearTimeout = clearTimeout;

export const FIREBASE_PROJECT = "torneos-inventados";
export const FAMILY_USER = "family:";
export type SecondsFromNow = { secondsFromNow: number };
export type IdToken = { claims?: Record<string, unknown>; kid?: unknown; signedWith?: string; tamperedWith?: Record<string, unknown> };
export type GoogleAnswer = string[] | "unreachable" | "slow" | "fails" | "redirects" | "not_json" | "without_keys" | "broken_key" | "one_broken_key";

const keyPairs = new Map<string, Promise<CryptoKeyPair>>();
const encodeBytes = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const encodeJson = (value: unknown) => encodeBytes(new TextEncoder().encode(JSON.stringify(value)));

function keyPairOf(name: string) {
  const pair = keyPairs.get(name) ?? (crypto.subtle.generateKey(RSA, true, ["sign", "verify"]) as Promise<CryptoKeyPair>);
  keyPairs.set(name, pair);
  return pair;
}

const isRelative = (value: unknown): value is SecondsFromNow => typeof value === "object" && value !== null && "secondsFromNow" in value;

export async function idTokenOf(user: string, now: string, { claims = {}, kid = USUAL_KEY, signedWith, tamperedWith }: IdToken = {}) {
  const issuedAt = Math.floor(Date.parse(now) / 1000);
  const usual = {
    iss: `https://securetoken.google.com/${FIREBASE_PROJECT}`, aud: FIREBASE_PROJECT, auth_time: issuedAt, user_id: `uid-${user}`, sub: `uid-${user}`, iat: issuedAt, exp: issuedAt + 3600,
    email: `${user}@correo.example`, email_verified: true, firebase: { identities: { email: [`${user}@correo.example`] }, sign_in_provider: "password" },
  };
  const sent = Object.fromEntries(Object.entries({ ...usual, ...claims }).filter(([, value]) => value !== null).map(([name, value]) => [name, isRelative(value) ? issuedAt + value.secondsFromNow : value]));
  const header = encodeJson({ alg: "RS256", typ: "JWT", ...(kid === null ? {} : { kid }) });
  const { privateKey } = await keyPairOf(signedWith ?? (typeof kid === "string" ? kid : USUAL_KEY));
  const signature = await crypto.subtle.sign(RSA.name, privateKey, new TextEncoder().encode(`${header}.${encodeJson(sent)}`));
  return `${header}.${encodeJson({ ...sent, ...tamperedWith })}.${encodeBytes(new Uint8Array(signature))}`;
}

async function publicKeyOf(kid: string) {
  const { n, e } = (await crypto.subtle.exportKey("jwk", (await keyPairOf(kid)).publicKey)) as JsonWebKey;
  return { kid, n, e, kty: "RSA", alg: "RS256", use: "sig" };
}

const withKeys = async (kids: string[]) => Response.json({ keys: await Promise.all(kids.map(publicKeyOf)) }, { headers: { "Cache-Control": "public, max-age=19800" } });

const wait = (milliseconds: number, signal?: AbortSignal | null) =>
  new Promise((resolve, reject) => {
    realSetTimeout(resolve, milliseconds);
    signal?.addEventListener("abort", () => reject(signal.reason));
  });

const clocksOfSignals = new Map<AbortSignal, ReturnType<typeof setTimeout>>();

function signalThatCanBeStopped(milliseconds: number) {
  const controller = new AbortController();
  clocksOfSignals.set(controller.signal, realSetTimeout(() => controller.abort(new DOMException("The operation was aborted due to timeout", "TimeoutError")), milliseconds));
  return controller.signal;
}

function stopClockSoTheObjectCanSleep(signal?: AbortSignal | null) {
  if (!signal) return;
  realClearTimeout(clocksOfSignals.get(signal));
  clocksOfSignals.delete(signal);
}

class Google {
  #answers: GoogleAnswer[] = [];
  downloads = 0;

  expect(answers: GoogleAnswer[] = []) {
    this.#answers = [...answers];
    this.downloads = 0;
  }

  async answer(input: RequestInfo | URL, init?: RequestInit): Promise<Response | null> {
    const request = new Request(input, init);
    if (request.url !== ADDRESS) return null;
    const signal = init?.signal ?? (input instanceof Request ? input.signal : null);
    try {
      return await this.#answerKeys(request, signal);
    } finally {
      stopClockSoTheObjectCanSleep(signal);
    }
  }

  async #answerKeys({ method, redirect }: Request, signal: AbortSignal | null) {
    if (method !== "GET") throw new Error(`las claves de Google se piden con GET, no con ${method}`);
    this.downloads++;
    const answer = this.#answers.shift() ?? [USUAL_KEY];
    if (Array.isArray(answer)) return withKeys(answer);
    if (answer === "unreachable") throw new TypeError("Network connection lost.");
    if (answer === "slow") await wait(SLOW_ANSWER_MILLISECONDS, signal);
    if (answer === "fails") return Response.json({ keys: [await publicKeyOf(USUAL_KEY)] }, { status: 500 });
    if (answer === "redirects" && redirect === "manual") return new Response(null, { status: 302, headers: { Location: "https://otra.example/" } });
    if (answer === "not_json") return new Response("<html>no son claves</html>");
    if (answer === "without_keys") return Response.json({ keys: [] });
    if (answer === "one_broken_key") return Response.json({ keys: [await publicKeyOf(USUAL_KEY), BROKEN_KEY] });
    if (answer === "broken_key") return Response.json({ keys: [BROKEN_KEY] });
    return withKeys([USUAL_KEY]);
  }
}

export const google = new Google();

export function standInForGoogle() {
  AbortSignal.timeout = signalThatCanBeStopped;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => (await google.answer(input, init)) ?? realFetch(input, init);
}
