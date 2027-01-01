import { enrolled, FESTIVAL, HEAVY, LIGHT, POOMSAE, running } from "./athlete_update.ts";
import { badWeight, SECRET_SHOWN } from "./athletes.ts";
import { badPathId, BROKEN_JSON, inBody, missing, NO_REGISTRATION, notPositiveWeight, problems, tooHeavyForAPerson } from "./errors.ts";
import { AWARDS, NO_WEIGHTS, refused, SECRET_ATHLETE, STAFF } from "./registrations.ts";
import { allowSecondWeighIn, clearWeighIn, disqualify, weigh } from "./requests.ts";
import { type Case, category, detail, type Request, type Row, type Scene, tournament } from "./scene.ts";

const LIMITED = 1;
const OPEN_BELOW = 7;
const NOT_WEIGHING = detail("El pesaje solo se carga con el torneo en pesaje");
const NEEDS_NO_WEIGH_IN = detail("Esta inscripción no necesita pesaje");
const cannot = (ending: string) => detail(`No se puede hacer esto: el atleta ${ending}`);
const ENDINGS: Record<string, string> = {
  PENDING: "todavía no se pesó",
  FAILED_FIRST: "no entró en el primer pesaje y espera la decisión",
  SECOND_ALLOWED: "tiene habilitado el segundo pesaje",
  CLEARED: "ya está habilitado",
  DISQUALIFIED: "ya está descalificado",
  NO_SHOW: "no se presentó",
};
const PENDING = { weigh_in_status: "PENDING", ...NO_WEIGHTS };
const FAILED = { weigh_in_status: "FAILED_FIRST", first_weight_kg: 41.5, second_weight_kg: null };
const SECOND_ALLOWED = { weigh_in_status: "SECOND_ALLOWED", first_weight_kg: 41.5, second_weight_kg: null };
const CLEARED = { weigh_in_status: "CLEARED", first_weight_kg: 41.5, second_weight_kg: 39.5 };
const DISQUALIFIED = { weigh_in_status: "DISQUALIFIED", first_weight_kg: 41.5, second_weight_kg: 40.5 };
const NO_SHOW = { weigh_in_status: "NO_SHOW", ...NO_WEIGHTS };
const NOT_REQUIRED = { weigh_in_status: "NOT_REQUIRED", ...NO_WEIGHTS };
type Stored = typeof PENDING | typeof FAILED | typeof CLEARED;

const offered = running(["WEIGH_IN"], []).categories!.map((row) => (row.id === LIGHT ? { ...row, min_weight: 36.1, weight_label: "36.1–40 kg" } : row));
const weighing = (stored: Stored, { status = "WEIGH_IN", category_id = LIMITED, registrations = [enrolled(1, category_id, stored)], more = {} }: { status?: string; category_id?: number; registrations?: Row[]; more?: Scene } = {}): Scene =>
  running([status], registrations, SECRET_ATHLETE, { ...STAFF, categories: [...offered, category(OPEN_BELOW, { min_weight: null })], ...more });
const shown = (stored: Stored) => ({ id: 1, athlete_id: 1, ...stored, weigh_in_status: stored.weigh_in_status.toLowerCase() });
const saved = (stored: Stored, category_id = LIMITED) => ({ registrations: { 1: { athlete_id: 1, category_id, ...stored } } });
const WHOLE = {
  athlete: SECRET_SHOWN,
  category: {
    id: LIMITED, tournament_id: 1, discipline: "sparring", gender: "male", age_label: "Cadete", min_age: 10, max_age: null, weight_label: "36.1–40 kg", min_weight: 36.1, max_weight: 40, rounds_to_win: 2, area_id: null,
    grade_group_id: 1, grade_group_name: "Única", name: "Única · Cadete · Masculino · 36.1–40 kg", has_bracket: false, is_festival: false,
  },
  poomsae_absence: null, registered_by_account_id: null,
};
const becomes = (id: string, scene: Scene, request: Request, stored: Stored, category_id = LIMITED): Case => ({ id, scene, request, status: 200, body: { ...shown(stored), category_id }, after: saved(stored, category_id) });
const besideAnother = (id: string, both: Stored, request: Request, stored: Stored): Case => ({
  id, scene: weighing(both, { registrations: [enrolled(1, LIMITED, { athlete_id: 2, ...both }), enrolled(2, LIMITED, both)] }), request, status: 200,
  body: { ...shown(stored), id: 2 }, after: { registrations: { 1: { athlete_id: 2, ...both }, 2: { athlete_id: 1, ...stored } } },
});
const conflict = (id: string, scene: Scene, request: Request, body: object, stored: Stored, category_id = LIMITED): Case => ({ id, scene, request, status: 409, body, after: saved(stored, category_id) });
const cleared = (first_weight_kg: number) => ({ weigh_in_status: "CLEARED", first_weight_kg, second_weight_kg: null });
const failed = (first_weight_kg: number) => ({ weigh_in_status: "FAILED_FIRST", first_weight_kg, second_weight_kg: null });
const weighs = (weight_kg: unknown) => weigh({ weight_kg });
const badBody = (id: string, body: unknown, ...found: object[]): Case => ({ id, scene: weighing(PENDING), request: weigh(body), status: 422, body: problems(...found), after: saved(PENDING) });
const ONE_MILLISECOND_LEFT = "2026-11-15 14:00:00.001000";
const stillOpen = { status: "REGISTRATION_OPEN", more: { tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline: ONE_MILLISECOND_LEFT })] } };

const recording: Case[] = [
  { ...becomes("weigh-01", weighing(PENDING), weighs(39.5), cleared(39.5)), body: { ...shown(cleared(39.5)), category_id: LIMITED, ...WHOLE }, absent: ["award_delivered"] },
  becomes("weigh-02", weighing(PENDING), weighs(40), cleared(40)),
  becomes("weigh-03", weighing(PENDING), weighs(36.1), cleared(36.1)),
  becomes("weigh-04", weighing(PENDING), weighs(40.1), failed(40.1)),
  becomes("weigh-05", weighing(PENDING), weighs(36), failed(36)),
  becomes("weigh-06", weighing(PENDING, { category_id: HEAVY }), weighs(200), cleared(200), HEAVY),
  becomes("weigh-07", weighing(PENDING, { category_id: OPEN_BELOW }), weighs(0.1), cleared(0.1), OPEN_BELOW),
  becomes("weigh-08", weighing(SECOND_ALLOWED), weighs(40), { ...CLEARED, second_weight_kg: 40 }),
  becomes("weigh-09", weighing(SECOND_ALLOWED), weighs(40.1), { ...DISQUALIFIED, second_weight_kg: 40.1 }),
  ...[FAILED, CLEARED, DISQUALIFIED, NO_SHOW].map((stored, index) => conflict(`weigh-${10 + index}`, weighing(stored), weighs(39), cannot(ENDINGS[stored.weigh_in_status]!), stored)),
  conflict("weigh-14", weighing(NOT_REQUIRED, { category_id: FESTIVAL }), weighs(39), NEEDS_NO_WEIGH_IN, NOT_REQUIRED, FESTIVAL),
  conflict("weigh-15", weighing(NOT_REQUIRED, { category_id: POOMSAE }), weighs(39), NEEDS_NO_WEIGH_IN, NOT_REQUIRED, POOMSAE),
  conflict("weigh-16", weighing(PENDING, stillOpen), weighs(39), NOT_WEIGHING, PENDING),
  becomes("weigh-17", weighing(PENDING, { status: "OVERDUE" }), weighs(39), cleared(39)),
  ...["DRAFT", "IN_PROGRESS", "FINISHED"].map((status, index) => conflict(`weigh-${18 + index}`, weighing(PENDING, { status }), weighs(39), NOT_WEIGHING, PENDING)),
  conflict("weigh-21", weighing(CLEARED, { status: "IN_PROGRESS" }), weighs(39), NOT_WEIGHING, CLEARED),
  conflict("weigh-22", weighing(NOT_REQUIRED, { status: "IN_PROGRESS", category_id: FESTIVAL }), weighs(39), NOT_WEIGHING, NOT_REQUIRED, FESTIVAL),
  { id: "weigh-23", scene: weighing(PENDING), request: weigh({ weight_kg: 39 }, "weigher", 99), status: 404, body: NO_REGISTRATION, after: saved(PENDING) },
  badBody("weigh-24", { weight_kg: 0 }, notPositiveWeight(0)),
  badBody("weigh-25", { weight_kg: -1 }, notPositiveWeight(-1)),
  badBody("weigh-26", { weight_kg: -0.05 }, notPositiveWeight(-0.05)),
  badBody("weigh-27", { weight_kg: 40.05 }, badWeight(40.05)),
  becomes("weigh-28", weighing(PENDING), weighs(" 39.5 "), cleared(39.5)),
  badBody("weigh-29", {}, missing("weight_kg", {})),
  badBody("weigh-30", { weight_kg: null }, inBody("float_type", "weight_kg", "Tiene que ser un número", null)),
  {
    ...becomes("weigh-31", running(["WEIGH_IN"], [enrolled(1, LIGHT)], { weight_kg: 60, birth_date: "2020-01-01", gender: "FEMALE", grade: "KUP_6" }, { ...STAFF, grade_groups: [{ ...running(["WEIGH_IN"], []).grade_groups![0]!, from_grade: "KUP_5" }] }), weighs(39), cleared(39)),
    after: { registrations: { 1: cleared(39) }, athletes: { 1: { weight_kg: 60 } } },
  },
  { id: "weigh-32", scene: weighing(PENDING), request: weigh({ weight_kg: "x" }, "weigher", "abc"), status: 422, body: problems(badPathId("registration_id", "abc"), inBody("float_parsing", "weight_kg", "Tiene que ser un número", "x")) },
  ...["table", AWARDS, null].map((who, index) => refused(`weigh-${33 + index}`, weighing(PENDING), weigh({ weight_kg: 39 }, who), saved(PENDING))),
  becomes("weigh-36", weighing(PENDING), weigh({ weight_kg: 39 }, "chief"), cleared(39)),
  { id: "weigh-37", scene: weighing(PENDING), request: weigh("{", null), status: 422, body: BROKEN_JSON },
  becomes("weigh-38", weighing(PENDING), weigh({ weight_kg: 45, weigh_in_status: "cleared" }), failed(45)),
  besideAnother("weigh-39", PENDING, weigh({ weight_kg: 39 }, "weigher", 2), cleared(39)),
  becomes("weigh-40", weighing(SECOND_ALLOWED), weighs(36.1), { ...CLEARED, second_weight_kg: 36.1 }),
  becomes("weigh-41", weighing(SECOND_ALLOWED), weighs(36), { ...DISQUALIFIED, second_weight_kg: 36 }),
  badBody("weigh-42", { weight_kg: "nan" }, tooHeavyForAPerson("nan")),
  badBody("weigh-43", { weight_kg: "inf" }, tooHeavyForAPerson("inf")),
  becomes("weigh-44", weighing(PENDING), weighs(0.1), failed(0.1)),
  becomes("weigh-45", weighing(PENDING), weighs(300), failed(300)),
  badBody("weigh-46", { weight_kg: 300.1 }, tooHeavyForAPerson(300.1)),
  badBody("weigh-47", { weight_kg: 300.15 }, tooHeavyForAPerson(300.15)),
];

const clearing: Case[] = [
  { ...becomes("clearweigh-01", weighing(CLEARED), clearWeighIn(), PENDING), body: { ...shown(PENDING), category_id: LIMITED, ...WHOLE } },
  ...[FAILED, SECOND_ALLOWED, DISQUALIFIED, PENDING].map((stored, index) => becomes(`clearweigh-0${2 + index}`, weighing(stored), clearWeighIn(), PENDING)),
  conflict("clearweigh-06", weighing(NOT_REQUIRED, { category_id: FESTIVAL }), clearWeighIn(), NEEDS_NO_WEIGH_IN, NOT_REQUIRED, FESTIVAL),
  conflict("clearweigh-07", weighing(NOT_REQUIRED, { category_id: POOMSAE }), clearWeighIn(), NEEDS_NO_WEIGH_IN, NOT_REQUIRED, POOMSAE),
  conflict("clearweigh-08", weighing(CLEARED, stillOpen), clearWeighIn(), NOT_WEIGHING, CLEARED),
  becomes("clearweigh-09", weighing(CLEARED, { status: "OVERDUE" }), clearWeighIn(), PENDING),
  ...["IN_PROGRESS", "DRAFT", "FINISHED"].map((status, index) => conflict(`clearweigh-${10 + index}`, weighing(CLEARED, { status }), clearWeighIn(), NOT_WEIGHING, CLEARED)),
  { id: "clearweigh-13", scene: weighing(CLEARED), request: clearWeighIn(99), status: 404, body: NO_REGISTRATION, after: saved(CLEARED) },
  ...["table", AWARDS, null].map((who, index) => refused(`clearweigh-${14 + index}`, weighing(CLEARED), clearWeighIn(1, who), saved(CLEARED))),
  becomes("clearweigh-17", weighing(CLEARED), clearWeighIn(1, "chief"), PENDING),
  { id: "clearweigh-18", scene: weighing(CLEARED), request: clearWeighIn("abc"), status: 422, body: problems(badPathId("registration_id", "abc")) },
  becomes("clearweigh-19", weighing(NO_SHOW), clearWeighIn(), PENDING),
  besideAnother("clearweigh-20", CLEARED, clearWeighIn(2), PENDING),
  { ...becomes("clearweigh-21", weighing(SECOND_ALLOWED), weighs(39), cleared(39)), before: [clearWeighIn()] },
];

const deciding = (prefix: string, decide: typeof disqualify, decision: string): Case[] => {
  const id = (number: number) => `${prefix}-${String(number).padStart(2, "0")}`;
  const decided = { ...FAILED, weigh_in_status: decision };
  return [
    { ...becomes(id(1), weighing(FAILED), decide(), decided), body: { ...shown(decided), category_id: LIMITED, ...WHOLE } },
    ...[PENDING, SECOND_ALLOWED, CLEARED, DISQUALIFIED, NO_SHOW].map((stored, index) => conflict(id(2 + index), weighing(stored), decide(), cannot(ENDINGS[stored.weigh_in_status]!), stored)),
    ...[FESTIVAL, POOMSAE].map((category_id, index) => conflict(id(7 + index), weighing(NOT_REQUIRED, { category_id }), decide(), NEEDS_NO_WEIGH_IN, NOT_REQUIRED, category_id)),
    conflict(id(9), weighing(FAILED, stillOpen), decide(), NOT_WEIGHING, FAILED),
    becomes(id(10), weighing(FAILED, { status: "OVERDUE" }), decide(), decided),
    ...["IN_PROGRESS", "DRAFT", "FINISHED"].map((status, index) => conflict(id(11 + index), weighing(FAILED, { status }), decide(), NOT_WEIGHING, FAILED)),
    { id: id(14), scene: weighing(FAILED), request: decide(99), status: 404, body: NO_REGISTRATION, after: saved(FAILED) },
    ...["table", AWARDS, null].map((who, index) => refused(id(15 + index), weighing(FAILED), decide(1, who), saved(FAILED))),
    becomes(id(18), weighing(FAILED), decide(1, "chief"), decided),
    { id: id(19), scene: weighing(FAILED), request: decide("abc"), status: 422, body: problems(badPathId("registration_id", "abc")), after: saved(FAILED) },
    becomes(id(20), weighing(FAILED), decide(1, "weigher", "{"), decided),
    besideAnother(id(21), FAILED, decide(2), decided),
  ];
};

export const weighIns = [...recording, ...clearing, ...deciding("secondweigh", allowSecondWeighIn, "SECOND_ALLOWED"), ...deciding("disqualify", disqualify, "DISQUALIFIED")];
