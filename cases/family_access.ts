import type { GoogleAnswer, IdToken } from "../judge/google_keys.ts";
import { BROKEN_JSON, CHALLENGE, EXPIRED, FORBIDDEN, INVALID_TOKEN, KEYS_UNAVAILABLE, MISSING_TOKEN, NO_ATHLETE, NO_TOURNAMENT, NOT_VERIFIED, ONLY_ACCOUNTS, REGISTRANTS_ARE_SECRET } from "./errors.ts";
import { callMatch, createClub, createMyAthlete, seeLive, seeMyAccount, seeMyAthlete, seeRegistrants, seeTournament } from "./requests.ts";
import { type Case, NOW_STORED, podiums, type Request, type Row, type Scene, scene, whoAmI } from "./scene.ts";

const FAMILY = "family:ana";
export const account = (id: number, user: string, values: Row = {}): Row => ({ id, firebase_uid: `uid-${user}`, email: `${user}@correo.example`, name: null, is_active: 1, created_at: "2026-01-01 00:00:00.000000", ...values });
export const withAna = (values: Row = {}, more: Scene = {}) => scene({ accounts: [account(1, "ana", values)], ...more });
const ANA_SHOWN = { id: 1, email: "ana@correo.example", name: null, is_active: true };
const NO_ACCOUNTS = { accounts: 0 };
const ONE_ACCOUNT = { accounts: 1 };
const inSeconds = (secondsFromNow: number) => ({ secondsFromNow });
const letters = (count: number) => "x".repeat(count);
const emailOf = (length: number) => `${letters(length - "@correo.example".length)}@correo.example`;

const encodedJson = (value: object) => btoa(JSON.stringify(value)).replaceAll("=", "");
const HEADER_OF_A_FAMILY = encodedJson({ alg: "RS256", typ: "JWT", kid: "clave-1" });
const badlyMade = (request: Request, ...parts: string[]): Request => ({ ...request, who: null, authorization: `Bearer ${[HEADER_OF_A_FAMILY, ...parts].join(".")}` });
const IN_THE_TOKEN = ["eyJ", "ana@correo.example", "uid-ana"];
const withoutLeaks = (example: Case): Case => ({ ...example, settings: {}, privateTexts: IN_THE_TOKEN });
const enters = (id: string, idToken: IdToken, shown: object = {}): Case => ({ id, scene: scene(), request: seeMyAccount(FAMILY, idToken), status: 200, body: { ...ANA_SHOWN, ...shown }, count: ONE_ACCOUNT });
const refused = (id: string, idToken: IdToken, body: object = INVALID_TOKEN, status = 401): Case => ({ id, scene: scene(), request: seeMyAccount(FAMILY, idToken), status, body, count: NO_ACCOUNTS });
const unverified = (id: string, claims: object) => refused(id, { claims: { ...claims } }, NOT_VERIFIED, 403);
const withoutIdToken = (id: string, who: string | null, status: number, body: object): Case => ({ id, scene: scene(), request: seeMyAccount(who), status, body, count: NO_ACCOUNTS });
const updates = (id: string, saved: Row, claims: object, stored: Row): Case => ({
  id, scene: withAna(saved), request: seeMyAccount(FAMILY, { claims: { ...claims } }), status: 200, body: { ...ANA_SHOWN, ...stored }, after: { accounts: { 1: { ...account(1, "ana"), ...stored } } }, count: ONE_ACCOUNT,
});

const entering: Case[] = [
  { ...enters("family-01", {}), after: { accounts: { 1: { ...account(1, "ana"), created_at: NOW_STORED } } } },
  { ...withoutIdToken("family-02", null, 401, MISSING_TOKEN), headers: CHALLENGE },
  { id: "family-03", scene: scene(), request: { ...seeMyAccount(null), authorization: "Basic abc" }, status: 401, body: MISSING_TOKEN },
  withoutIdToken("family-04", "admin", 403, ONLY_ACCOUNTS),
  withoutIdToken("family-05", "table", 403, ONLY_ACCOUNTS),
  withoutIdToken("family-06", "inactive_table", 403, ONLY_ACCOUNTS),
  withoutIdToken("family-07", "expired", 401, EXPIRED),
  withoutIdToken("family-08", "foreign_signature", 401, INVALID_TOKEN),
  { ...withoutIdToken("family-09", "garbage", 401, INVALID_TOKEN), google: { downloads: 0 } },
  { ...refused("family-10", { kid: null }), google: { downloads: 0 } },
  { ...refused("family-11", { kid: "" }), google: { downloads: 0 } },
  refused("family-12", { kid: "clave-ajena" }),
  withoutLeaks(refused("family-13", { signedWith: "clave-ajena" })),
  refused("family-14", { tamperedWith: { sub: "uid-beto" } }),
  { ...refused("family-15", { claims: { exp: inSeconds(-40) } }, EXPIRED), headers: CHALLENGE },
  enters("family-16", { claims: { exp: inSeconds(-20) } }),
  refused("family-17", { claims: { exp: inSeconds(-40) }, signedWith: "clave-ajena" }),
  refused("family-18", { claims: { iat: inSeconds(40) } }),
  enters("family-19", { claims: { iat: inSeconds(20) } }),
  refused("family-20", { claims: { auth_time: inSeconds(40) } }),
  enters("family-21", { claims: { auth_time: inSeconds(20) } }),
  refused("family-22", { claims: { auth_time: null } }),
  refused("family-23", { claims: { exp: null } }),
  refused("family-24", { claims: { iat: null } }),
  refused("family-25", { claims: { aud: "otro-proyecto" } }),
  refused("family-26", { claims: { iss: "https://securetoken.google.com/otro-proyecto" } }),
  refused("family-27", { claims: { exp: inSeconds(-40), aud: "otro-proyecto" } }, EXPIRED),
  refused("family-28", { claims: { sub: "" } }),
  refused("family-29", { claims: { sub: null } }),
  refused("family-30", { claims: { sub: letters(129) } }),
  { ...enters("family-31", { claims: { sub: letters(128) } }), after: { accounts: { 1: { firebase_uid: letters(128) } } } },
  unverified("family-32", { email: null }),
  withoutLeaks(unverified("family-33", { email_verified: false })),
  unverified("family-34", { email_verified: "true" }),
  unverified("family-35", { email: emailOf(255) }),
  enters("family-36", { claims: { email: emailOf(254) } }, { email: emailOf(254) }),
  { ...refused("family-37", {}), google: { withoutProject: true, downloads: 0 } },
  { id: "family-38", scene: withAna({ is_active: 0, email: "vieja@correo.example" }), request: seeMyAccount(), status: 401, body: INVALID_TOKEN, headers: CHALLENGE, after: { accounts: { 1: { is_active: 0, email: "ana@correo.example" } } } },
  updates("family-39", { email: "vieja@correo.example", name: "Ana" }, { name: "Ana María" }, { name: "Ana María" }),
  updates("family-40", { name: "Ana" }, {}, { name: null }),
  updates("family-41", {}, { name: letters(121) }, { name: letters(120) }),
  updates("family-42", {}, { name: "🥋".repeat(121) }, { name: "🥋".repeat(120) }),
  updates("family-43", { name: "Ana" }, { name: "" }, { name: null }),
  updates("family-44", { name: "Ana" }, { name: 5 }, { name: null }),
  updates("family-45", {}, { name: " Ana  Quispe ", email: "Ana@Correo.example" }, { name: " Ana  Quispe ", email: "Ana@Correo.example" }),
  { id: "family-46", scene: withAna(), request: seeMyAccount("family:beto", { claims: { email: "ana@correo.example" } }), status: 200, body: { id: 2, email: "ana@correo.example" }, count: { accounts: 2 } },
  { id: "family-47", scene: scene(), request: seeMyAthlete(99), status: 404, body: NO_ATHLETE, count: ONE_ACCOUNT },
  { id: "family-48", scene: scene(), request: createMyAthlete({}), status: 422, count: ONE_ACCOUNT },
  { id: "family-49", scene: scene(), request: createMyAthlete("{"), status: 422, body: BROKEN_JSON, count: NO_ACCOUNTS },
  { id: "family-50", scene: scene(), request: { ...seeMyAthlete("abc"), idToken: { claims: { email_verified: false } } }, status: 403, body: NOT_VERIFIED, count: NO_ACCOUNTS },
  { id: "family-51", scene: scene(), before: [seeMyAccount()], request: seeMyAccount(), status: 200, body: ANA_SHOWN, count: ONE_ACCOUNT },
  { id: "family-52", scene: scene(), request: seeMyAccount(), atOnce: 3, status: 200, body: ANA_SHOWN, count: ONE_ACCOUNT, google: { downloads: 1 } },
  { id: "family-53", scene: withAna(), before: [seeMyAccount(FAMILY, { claims: { name: "Ana" } }), seeMyAccount(FAMILY, { claims: { name: "Ana María" } })], request: seeMyAccount("family:beto"), status: 200, body: { id: 2 }, count: { accounts: 2 } },
  { id: "family-54", scene: scene(), request: badlyMade(seeMyAccount(), encodedJson({ sub: "uid-ana" }), "***"), status: 401, body: INVALID_TOKEN, count: NO_ACCOUNTS },
  { id: "family-55", scene: scene(), request: badlyMade(seeMyAccount(), encodedJson({ sub: "uid-ana" })), status: 401, body: INVALID_TOKEN, count: NO_ACCOUNTS },
  { id: "family-56", scene: scene(), request: badlyMade(seeMyAccount(), "***", ""), status: 401, body: INVALID_TOKEN, count: NO_ACCOUNTS },
  { ...refused("family-57", { kid: 5 }), google: { downloads: 0 } },
  refused("family-58", { claims: { exp: inSeconds(-40), auth_time: null } }),
  refused("family-59", { claims: { exp: inSeconds(-40), iat: inSeconds(40) } }),
  refused("family-60", { claims: { exp: inSeconds(-40), sub: "" } }, EXPIRED),
];

const elsewhere = (id: string, request: Request, status: number, body: object, from: Scene = scene(), idToken?: IdToken): Case => ({ id, scene: from, request: { ...request, ...(idToken && { idToken }) }, status, body, needs: ["read_my_account"] });
const withStatus = (status: string) => scene({}, status);
const openUntilNextWeek = scene({ tournaments: [{ ...scene().tournaments![0]!, status: "REGISTRATION_OPEN", registration_deadline: "2026-11-22 14:00:00.000000" }] });

const inTheRestOfTheApi: Case[] = [
  { ...elsewhere("outside-01", seeTournament(1, FAMILY), 200, { id: 1 }), count: NO_ACCOUNTS },
  elsewhere("outside-02", seeTournament(1, FAMILY), 404, NO_TOURNAMENT, withStatus("DRAFT")),
  elsewhere("outside-03", seeRegistrants(1, FAMILY), 403, REGISTRANTS_ARE_SECRET, openUntilNextWeek),
  { ...elsewhere("outside-04", createClub({ name: "Intruso" }, FAMILY), 403, FORBIDDEN), count: { accounts: 0, clubs: 3 } },
  elsewhere("outside-05", callMatch(1, FAMILY), 403, FORBIDDEN),
  elsewhere("outside-06", whoAmI(FAMILY), 403, FORBIDDEN),
  elsewhere("outside-07", seeTournament(1, FAMILY), 401, EXPIRED, scene(), { claims: { exp: inSeconds(-40) } }),
  elsewhere("outside-08", seeTournament(1, FAMILY), 401, INVALID_TOKEN, scene(), { claims: { aud: "otro-proyecto" } }),
  { ...elsewhere("outside-09", podiums(FAMILY), 200, [{}], scene(), { signedWith: "clave-ajena" }), google: { downloads: 0 } },
  elsewhere("outside-10", seeTournament(1, FAMILY), 200, { id: 1 }, scene(), { claims: { email_verified: false } }),
  elsewhere("outside-11", seeTournament(1, FAMILY), 200, { id: 1 }, withAna({ is_active: 0 })),
  { ...elsewhere("outside-12", seeTournament(1, FAMILY), 503, KEYS_UNAVAILABLE), google: { answers: ["unreachable"] } },
  { ...elsewhere("outside-13", createClub({ name: "Intruso" }, FAMILY), 503, KEYS_UNAVAILABLE), google: { answers: ["unreachable"] } },
  elsewhere("outside-14", createClub({ name: "Intruso" }, FAMILY), 401, INVALID_TOKEN, scene(), { signedWith: "clave-ajena" }),
  elsewhere("outside-15", seeLive(1, FAMILY), 200, { tournament_id: 1 }),
  { ...elsewhere("outside-16", seeTournament(1, FAMILY), 401, INVALID_TOKEN), google: { withoutProject: true, downloads: 0 } },
  elsewhere("outside-17", badlyMade(seeTournament(), encodedJson({ sub: "uid-ana" }), "***"), 401, INVALID_TOKEN),
];

const NOON = Date.parse("2026-11-15T14:00:00Z");
const later = (seconds: number, request: Request = seeMyAccount()): Request => ({ ...request, at: new Date(NOON + seconds * 1000).toISOString() });
const NEW_KEY = { kid: "clave-2" };
const asked = (id: string, downloads: number, before: Request[], request: Request, status: number, answers: GoogleAnswer[] = []): Case => ({
  id, scene: scene(), before, request, status, google: { answers, downloads }, body: { 200: ANA_SHOWN, 401: INVALID_TOKEN, 503: KEYS_UNAVAILABLE }[status],
});
const failing = (id: string, answer: GoogleAnswer) => asked(id, 1, [], seeMyAccount(), 503, [answer]);
const failed: Request = { ...seeMyAccount(), status: 503 };

const keys: Case[] = [
  asked("keys-01", 1, [seeMyAccount()], later(3599), 200),
  asked("keys-02", 2, [seeMyAccount()], later(3600), 200),
  asked("keys-03", 1, [seeMyAccount()], { ...later(3599), afterSleeping: true }, 200),
  asked("keys-04", 2, [seeMyAccount()], { ...later(3600), afterSleeping: true }, 200),
  asked("keys-05", 1, [seeMyAccount()], later(59, seeMyAccount(FAMILY, NEW_KEY)), 401, [["clave-1"], ["clave-1", "clave-2"]]),
  asked("keys-06", 2, [seeMyAccount()], later(60, seeMyAccount(FAMILY, NEW_KEY)), 200, [["clave-1"], ["clave-1", "clave-2"]]),
  asked("keys-07", 2, [seeMyAccount(), later(60, { ...seeMyAccount(FAMILY, NEW_KEY), status: 401 })], later(119, seeMyAccount(FAMILY, NEW_KEY)), 401),
  withoutLeaks(failing("keys-08", "unreachable")),
  failing("keys-09", "slow"),
  failing("keys-10", "fails"),
  failing("keys-11", "redirects"),
  failing("keys-12", "not_json"),
  failing("keys-13", "without_keys"),
  failing("keys-14", "broken_key"),
  asked("keys-15", 1, [failed], later(59), 503, ["unreachable"]),
  asked("keys-16", 2, [failed], later(60), 200, ["unreachable"]),
  asked("keys-17", 2, [seeMyAccount()], later(3600), 503, [["clave-1"], "unreachable"]),
  asked("keys-18", 2, [seeMyAccount()], later(60, seeMyAccount(FAMILY, NEW_KEY)), 503, [["clave-1"], "unreachable"]),
  asked("keys-19", 2, [seeMyAccount(), later(60, { ...seeMyAccount(FAMILY, NEW_KEY), status: 503 })], later(61), 200, [["clave-1"], "unreachable"]),
  asked("keys-20", 2, [seeMyAccount(), later(60, seeMyAccount(FAMILY, NEW_KEY))], later(61), 401, [["clave-1"], ["clave-2"]]),
  asked("keys-23", 2, [seeMyAccount(), later(60, { ...seeMyAccount(FAMILY, NEW_KEY), status: 503 })], later(120), 200, [["clave-1"], "unreachable"]),
  failing("keys-22", "one_broken_key"),
  asked("keys-21", 1, [seeMyAccount()], { ...later(59, seeMyAccount(FAMILY, NEW_KEY)), afterSleeping: true }, 401, [["clave-1"], ["clave-1", "clave-2"]]),
];

export const familyAccess = [...entering, ...inTheRestOfTheApi, ...keys];
