import { athlete, type Case, type Request, type Row, type Scene, scene } from "./scene.ts";
import { PRIVATE, SECRET_SHOWN, secretScene } from "./athletes.ts";
import { badPathId, below, BROKEN_JSON, FORBIDDEN, inBody, INVALID_TOKEN, missing, MISSING_TOKEN, NO_ACCOUNT, NO_ATHLETE, problems } from "./errors.ts";
import { account, withAna } from "./family_access.ts";
import { editAccount, linkAthlete, listAccounts, seeMyAccount, seeMyAthlete, unlinkAthlete } from "./requests.ts";
import { enrolled, LIGHT, running } from "./athlete_update.ts";
import { STAFF } from "./registrations.ts";

const FAMILY = "family:ana";
const people = scene({
  ...STAFF,
  accounts: [
    account(1, "ana", { email: "zoe@correo.example", name: "José Pérez" }), account(2, "beto", { email: "Luis@correo.example" }), account(3, "caro", { email: "álvaro@correo.example", name: "Caro", is_active: 0 }),
    account(4, "dani", { email: "luis@correo.example", name: "Strauß" }), account(5, "eva", { email: "beto@correo.example", name: "zoe" }),
  ],
});
const SECRET_TEXTS = ["correo.example", "Pérez", "Strauß"];
const ids = (...values: number[]) => values.map((id) => ({ id }));
const found = (id: string, query: string, ...accounts: number[]): Case => ({ id, scene: people, request: listAccounts(query), status: 200, body: ids(...accounts) });
const hidden = (id: string, from: Scene, request: Request, absent: string[], after: Case["after"] = {}): Case => ({
  id, scene: from, request, status: request.who === null ? 401 : 403, body: request.who === null ? MISSING_TOKEN : FORBIDDEN, absent, after,
});

const listing: Case[] = [
  {
    id: "accounts-01", scene: people, request: listAccounts(), status: 200, absent: ["uid-", "created_at"],
    body: [
      { id: 3, email: "álvaro@correo.example", name: "Caro", is_active: false }, { id: 5, email: "beto@correo.example", name: "zoe", is_active: true }, { id: 2, email: "Luis@correo.example", name: null, is_active: true },
      { id: 4, email: "luis@correo.example", name: "Strauß", is_active: true }, { id: 1, email: "zoe@correo.example", name: "José Pérez", is_active: true },
    ],
  },
  found("accounts-02", "?q=LUIS", 2, 4),
  found("accounts-03", "?q=jose%20perez", 1),
  found("accounts-04", "?q=zoe", 5, 1),
  found("accounts-05", "?q=strauss", 4),
  found("accounts-06", "?q=%20caro%20", 3),
  found("accounts-07", "?q=", 3, 5, 2, 4, 1),
  found("accounts-08", "?q=null"),
  found("accounts-09", "?q=%25"),
  found("accounts-10", "?q=uid-ana"),
  { id: "accounts-11", scene: scene(), request: listAccounts(), status: 200, body: [] },
  ...["table", "weigher", "premios", FAMILY, null].map((who, index) => hidden(`accounts-${12 + index}`, people, listAccounts("", who === "premios" ? "team:premios" : who), SECRET_TEXTS)),
  { id: "accounts-17", scene: people, request: listAccounts("", "chief"), status: 200, body: ids(3, 5, 2, 4, 1) },
  found("accounts-18", "?q=example%20jos"),
];

const YES_OR_NO = "Tiene que ser true o false";
const changed = (id: string, saved: number, body: unknown, is_active: boolean, who = "admin"): Case => ({
  id, scene: withAna({ is_active: saved, name: "Ana" }), request: editAccount(body, who), status: 200, body: { id: 1, email: "ana@correo.example", name: "Ana", is_active }, after: { accounts: { 1: account(1, "ana", { name: "Ana", is_active: Number(is_active) }) } },
});
const refusedEdit = (id: string, body: unknown, ...errors: object[]): Case => ({ id, scene: withAna(), request: editAccount(body), status: 422, body: problems(...errors), after: { accounts: { 1: account(1, "ana") } } });

const editing: Case[] = [
  changed("editaccount-01", 1, { is_active: false }, false),
  changed("editaccount-02", 0, { is_active: true }, true),
  changed("editaccount-03", 0, { is_active: false }, false),
  changed("editaccount-04", 1, { is_active: "off" }, false),
  { id: "editaccount-05", scene: withAna(), before: [editAccount({ is_active: false })], request: seeMyAccount(), status: 401, body: INVALID_TOKEN },
  { id: "editaccount-06", scene: withAna({ is_active: 0 }), before: [editAccount({ is_active: true })], request: seeMyAccount(), status: 200, body: { id: 1, is_active: true } },
  { id: "editaccount-07", scene: withAna(), request: editAccount({ is_active: false }, "admin", 99), status: 404, body: NO_ACCOUNT },
  refusedEdit("editaccount-08", {}, missing("is_active", {})),
  refusedEdit("editaccount-09", { is_active: null }, inBody("bool_type", "is_active", YES_OR_NO, null)),
  refusedEdit("editaccount-10", { is_active: false, email: "otro@correo.example" }, inBody("extra_forbidden", "email", "Este campo no existe", "otro@correo.example")),
  { id: "editaccount-11", scene: withAna(), request: editAccount({ is_active: "si" }, "admin", "abc"), status: 422, body: problems(badPathId("account_id", "abc"), inBody("bool_parsing", "is_active", YES_OR_NO, "si")) },
  ...["table", "weigher", FAMILY, null].map((who, index) => hidden(`editaccount-${12 + index}`, withAna({}, STAFF), editAccount({ is_active: false }, who), ["correo.example"], { accounts: { 1: { is_active: 1 } } })),
  changed("editaccount-16", 1, { is_active: false }, false, "chief"),
  { id: "editaccount-17", scene: withAna(), request: editAccount("{", null), status: 422, body: BROKEN_JSON },
  { ...changed("editaccount-18", 1, { is_active: false }, false), scene: { ...secretScene, accounts: [account(1, "ana", { name: "Ana" }), account(2, "beto")] }, after: { accounts: { 1: { is_active: 0 }, 2: { is_active: 1 } }, athletes: { 1: { account_id: 1 } } } },
];

const TWO_ACCOUNTS = { accounts: [account(1, "ana"), account(2, "beto", { is_active: 0 })] };
const ofAccount = (account_id: number | null, more: Scene = {}): Scene => ({ ...secretScene, ...TWO_ACCOUNTS, athletes: [{ ...secretScene.athletes![0]!, account_id }, athlete(2, 1)], ...more });
const linked = (id: string, from: number | null, to: number, body: object = { account_id: to }, who = "admin"): Case => ({
  id, scene: ofAccount(from), request: linkAthlete(body, who), status: 200, body: { ...SECRET_SHOWN, account_id: to }, absent: ["similar_athlete_ids"], after: { athletes: { 1: { account_id: to }, 2: { account_id: null } } },
});
const notLinked = (id: string, request: Request, status: number, body: object): Case => ({ id, scene: ofAccount(1), request, status, body, after: { athletes: { 1: { account_id: 1 }, 2: { account_id: null } } } });
const withRegistration = (account_id: number | null) => running(["IN_PROGRESS"], [enrolled(1, LIGHT, { weigh_in_status: "CLEARED", first_weight_kg: 40, registered_by_account_id: 1 })], { account_id }, TWO_ACCOUNTS);
const UNTOUCHED = { registrations: { 1: { athlete_id: 1, category_id: LIGHT, weigh_in_status: "CLEARED", first_weight_kg: 40, registered_by_account_id: 1 } } };
const childrenOf = (account_id: number, count: number): Row[] => Array.from({ length: count }, (_, index) => ({ ...athlete(index + 10, 1), account_id }));

const linking: Case[] = [
  linked("link-01", null, 1),
  linked("link-02", 1, 2),
  linked("link-03", 1, 1),
  { id: "link-04", scene: ofAccount(1), before: [linkAthlete({ account_id: 2 })], request: seeMyAthlete(), status: 404, body: NO_ATHLETE, absent: PRIVATE },
  { id: "link-05", scene: ofAccount(null), before: [linkAthlete({ account_id: 1 })], request: seeMyAthlete(), status: 200, body: SECRET_SHOWN },
  notLinked("link-06", linkAthlete({ account_id: 1 }, "admin", 99), 404, NO_ATHLETE),
  notLinked("link-07", linkAthlete({ account_id: 99 }), 404, NO_ACCOUNT),
  notLinked("link-08", linkAthlete({ account_id: 99 }, "admin", 99), 404, NO_ATHLETE),
  notLinked("link-09", linkAthlete({}), 422, problems(missing("account_id", {}))),
  notLinked("link-10", linkAthlete({ account_id: 0 }, "admin", "abc"), 422, problems(badPathId("athlete_id", "abc"), below("account_id", 1, 0))),
  notLinked("link-11", linkAthlete({ account_id: null }), 422, problems(inBody("int_type", "account_id", "Tiene que ser un número entero", null))),
  linked("link-12", 1, 2, { account_id: 2, name: "Otro" }),
  { id: "link-13", scene: withRegistration(1), request: linkAthlete({ account_id: 2 }), status: 200, body: { account_id: 2 }, after: UNTOUCHED },
  { id: "link-14", scene: ofAccount(null, { athletes: [{ ...secretScene.athletes![0]!, account_id: null }, ...childrenOf(1, 200)] }), request: linkAthlete({ account_id: 1 }), status: 200, body: { account_id: 1 } },
  ...["table", "weigher", FAMILY, null].map((who, index) => hidden(`link-${15 + index}`, ofAccount(1, STAFF), linkAthlete({ account_id: 2 }, who), PRIVATE, { athletes: { 1: { account_id: 1 } } })),
  linked("link-19", null, 1, { account_id: 1 }, "chief"),
  { id: "link-20", scene: ofAccount(1), request: linkAthlete("{", null), status: 422, body: BROKEN_JSON },
];

const unlinked = (id: string, from: number | null, who = "admin"): Case => ({ id, scene: ofAccount(from), request: unlinkAthlete(1, who), status: 200, body: { ...SECRET_SHOWN, account_id: null }, absent: ["similar_athlete_ids"], after: { athletes: { 1: { account_id: null } } } });
const unlinking: Case[] = [
  unlinked("unlink-01", 1),
  unlinked("unlink-02", null),
  { id: "unlink-03", scene: withRegistration(1), request: unlinkAthlete(), status: 200, body: { account_id: null }, after: UNTOUCHED },
  { id: "unlink-04", scene: ofAccount(1, { athletes: [1, 2].map((id) => ({ ...athlete(id, 1), account_id: 1 })) }), request: unlinkAthlete(), status: 200, body: { account_id: null }, after: { athletes: { 2: { account_id: 1 } } } },
  { id: "unlink-05", scene: ofAccount(1), request: unlinkAthlete(99), status: 404, body: NO_ATHLETE },
  { id: "unlink-06", scene: ofAccount(1), request: unlinkAthlete("abc"), status: 422, body: problems(badPathId("athlete_id", "abc")) },
  ...["table", "weigher", FAMILY, null].map((who, index) => hidden(`unlink-${String(7 + index).padStart(2, "0")}`, ofAccount(1, STAFF), unlinkAthlete(1, who), PRIVATE, { athletes: { 1: { account_id: 1 } } })),
  unlinked("unlink-11", 1, "chief"),
  { id: "unlink-12", scene: ofAccount(1), before: [unlinkAthlete()], request: seeMyAthlete(), status: 404, body: NO_ATHLETE, absent: PRIVATE },
];

export const accounts = [...listing, ...editing, ...linking, ...unlinking];
