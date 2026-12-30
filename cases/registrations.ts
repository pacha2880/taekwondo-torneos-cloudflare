import { enrolled, IN_SECOND, FEMALE, FEMALE_POOMSAE, FESTIVAL, HEAVY, LIGHT, NEXT_WEEK, POOMSAE, running } from "./athlete_update.ts";
import { PRIVATE, SECRET_SHOWN } from "./athletes.ts";
import { badPathId, below, BROKEN_JSON, FORBIDDEN, inBody, missing, MISSING_TOKEN, NO_ATHLETE, NO_CATEGORY, NO_REGISTRATION, NOT_OPEN, problems } from "./errors.ts";
import { changeCategory, enroll, listRegistrations, withdraw } from "./requests.ts";
import { athlete, bracket, type Case, category, detail, type Request, type Row, type Scene, tournament } from "./scene.ts";

const TEAM: [username: string, role: string][] = [["table", "CONTROL_TABLE"], ["weigher", "WEIGH_IN"], ["chief", "ADMIN"], ["premios", "AWARDS"]];
export const AWARDS = "team:premios";
export const STAFF: Scene = {
  team_users: TEAM.map(([username], index) => ({ id: index + 1, username, password_hash: "no-se-usa", is_active: 1 })),
  team_user_roles: TEAM.map(([, role], index) => ({ user_id: index + 1, role })),
};
export const SECRET_ATHLETE: Row = { name: "Mateo Quispe", ci: "7654321-1A", birth_date: "2013-03-07", weight_kg: 41.3, height_cm: 163, account_id: 1 };
export const refused = (id: string, scene: Scene, request: Request, after: Case["after"] = {}): Case => ({
  id, scene, request, status: request.who === null ? 401 : 403, body: request.who === null ? MISSING_TOKEN : FORBIDDEN, absent: PRIVATE, after,
});
export const NO_WEIGHTS = { first_weight_kg: null, second_weight_kg: null };
const categoryShown = (id: number, values: object) => ({
  id, tournament_id: 1, discipline: "sparring", gender: "male", age_label: "Cadete", min_age: 10, max_age: null, min_weight: null, max_weight: null, rounds_to_win: 2, area_id: null,
  grade_group_id: 1, grade_group_name: "Única", has_bracket: false, is_festival: false, ...values,
});
const HEAVY_SHOWN = categoryShown(HEAVY, { weight_label: "Más de 40 kg", min_weight: 40.1, name: "Única · Cadete · Masculino · Más de 40 kg" });
const POOMSAE_SHOWN = categoryShown(POOMSAE, { discipline: "poomsae", weight_label: "Todos los pesos", name: "Poomsae · Única · Cadete · Masculino" });

const at = (status: string, changes: Row = {}, registrations: Row[] = [], more: Scene = {}) => running([status], registrations, changes, { ...STAFF, ...more });
const open = (changes: Row = {}, registrations: Row[] = [], more: Scene = {}) => at("REGISTRATION_OPEN", changes, registrations, more);
const into = (category_id: number, athlete_id = 1) => enroll({ athlete_id, category_id });
const PENDING_IN = (category_id: number) => ({ category_id, weigh_in_status: "PENDING", ...NO_WEIGHTS });
const accepted = (id: string, scene: Scene, category_id: number, weigh_in_status = "pending", registrationId = 1): Case => ({
  id, scene, request: into(category_id), status: 201, body: { id: registrationId, athlete_id: 1, category_id, weigh_in_status, ...NO_WEIGHTS, athlete: { id: 1 }, category: { id: category_id } },
  after: { registrations: { [registrationId]: { athlete_id: 1, category_id, weigh_in_status: weigh_in_status.toUpperCase(), ...NO_WEIGHTS } } },
});
const rejected = (id: string, scene: Scene, category_id: number, status: number, text: string): Case => ({ id, scene, request: into(category_id), status, body: detail(text) });

const GENDER = "El género del atleta no coincide con el de la categoría";
const TOO_LIGHT = "El peso del atleta es menor al mínimo de la categoría";
const TOO_HEAVY = "El peso del atleta es mayor al máximo de la categoría";
const wrongAge = (age: number, limits: string) => `La edad del atleta (${age}) no corresponde a la categoría (${limits})`;
const FROM_TEN = "Cadete: 10 años o más";
const wrongGrade = (group: string) => `El grado del atleta no corresponde al grupo «${group}» de la categoría`;
const TAKEN = "El atleta ya está inscrito en esta categoría";
const takenElsewhere = (modality: string) => `El atleta ya está inscrito en otra categoría de ${modality} de este torneo`;
const twoGroups = (changes: Row): Scene =>
  open(changes, [], {
    grade_groups: [["Novatos", "KUP_10"], ["Avanzados", "KUP_5"]].map(([name, from_grade], position) => ({ id: position + 1, tournament_id: 1, position, name: name!, from_grade: from_grade!, poomsae_min_gold: null, poomsae_min_silver: null, poomsae_min_bronze: null })),
    categories: [category(1), category(2, { grade_group_id: 2 })],
  });
const inNotRequired = (id: number, category_id: number, values: Row = {}) => enrolled(id, category_id, { weigh_in_status: "NOT_REQUIRED", ...values });

const enrolling: Case[] = [
  {
    id: "enroll-01", scene: open(SECRET_ATHLETE), request: into(HEAVY), status: 201, absent: ["award_delivered"],
    body: { id: 1, athlete_id: 1, category_id: HEAVY, athlete: SECRET_SHOWN, category: HEAVY_SHOWN, weigh_in_status: "pending", poomsae_absence: null, ...NO_WEIGHTS, registered_by_account_id: null },
    after: { registrations: { 1: { athlete_id: 1, ...PENDING_IN(HEAVY), poomsae_absence: null, award_delivered_at: null, award_delivered_by: null, registered_by_account_id: null } } },
  },
  accepted("enroll-02", open(), POOMSAE, "not_required"),
  accepted("enroll-03", open({ birth_date: "2017-01-01" }), FESTIVAL, "not_required"),
  accepted("enroll-04", at("WEIGH_IN"), LIGHT),
  accepted("enroll-05", at("OVERDUE"), LIGHT),
  { id: "enroll-06", scene: at("DRAFT"), request: into(LIGHT), status: 409, body: NOT_OPEN },
  { id: "enroll-07", scene: at("IN_PROGRESS"), request: into(LIGHT), status: 409, body: NOT_OPEN },
  { id: "enroll-08", scene: at("FINISHED"), request: into(LIGHT), status: 409, body: NOT_OPEN },
  { id: "enroll-09", scene: open(), request: into(LIGHT, 99), status: 404, body: NO_ATHLETE },
  { id: "enroll-10", scene: open(), request: into(99), status: 404, body: NO_CATEGORY },
  { id: "enroll-11", scene: open(), request: into(99, 99), status: 404, body: NO_ATHLETE },
  rejected("enroll-12", open(), FEMALE, 422, GENDER),
  rejected("enroll-13", open(), HEAVY, 422, TOO_LIGHT),
  rejected("enroll-14", open({ weight_kg: 40.1 }), LIGHT, 422, TOO_HEAVY),
  accepted("enroll-15", open({ weight_kg: 40.1 }), HEAVY),
  rejected("enroll-16", open({ birth_date: "2017-01-01" }), LIGHT, 422, wrongAge(9, FROM_TEN)),
  rejected("enroll-17", open({ birth_date: "2016-12-31" }), FESTIVAL, 422, wrongAge(10, "Festival: 0 a 9 años")),
  accepted("enroll-18", open({ birth_date: "2016-12-31" }), LIGHT),
  rejected("enroll-19", twoGroups({ grade: "KUP_5" }), 1, 422, wrongGrade("Novatos")),
  rejected("enroll-20", twoGroups({ grade: "KUP_6" }), 2, 422, wrongGrade("Avanzados")),
  rejected("enroll-21", twoGroups({ gender: "FEMALE", weight_kg: 60, birth_date: "2020-01-01", grade: "DAN" }), 1, 422, GENDER),
  rejected("enroll-22", twoGroups({ weight_kg: 60, birth_date: "2020-01-01", grade: "DAN" }), 1, 422, TOO_HEAVY),
  rejected("enroll-23", twoGroups({ birth_date: "2020-01-01", grade: "DAN" }), 1, 422, wrongAge(6, FROM_TEN)),
  rejected("enroll-24", open({}, [enrolled(1, LIGHT)]), LIGHT, 409, TAKEN),
  rejected("enroll-25", open({}, [enrolled(1, HEAVY)]), LIGHT, 409, takenElsewhere("combate")),
  rejected("enroll-26", open({}, [inNotRequired(1, FEMALE_POOMSAE)]), POOMSAE, 409, takenElsewhere("poomsae")),
  rejected("enroll-27", open({}, [inNotRequired(1, FESTIVAL)]), LIGHT, 409, takenElsewhere("combate")),
  accepted("enroll-28", open({}, [inNotRequired(1, POOMSAE)]), LIGHT, "pending", 2),
  accepted("enroll-29", running(["REGISTRATION_OPEN", "REGISTRATION_OPEN"], [enrolled(1, IN_SECOND + LIGHT)], {}, STAFF), LIGHT, "pending", 2),
  rejected("enroll-30", open({ weight_kg: 60 }, [enrolled(1, LIGHT)]), LIGHT, 422, TOO_HEAVY),
  { id: "enroll-31", scene: at("IN_PROGRESS"), request: into(HEAVY), status: 409, body: NOT_OPEN },
  accepted("enroll-32", open({}, [enrolled(1, LIGHT, { athlete_id: 2 })]), LIGHT, "pending", 2),
  {
    id: "enroll-33", scene: open(SECRET_ATHLETE), request: enroll({ athlete_id: 1, category_id: HEAVY, weigh_in_status: "cleared", first_weight_kg: 41, registered_by_account_id: 1, id: 9 }), status: 201,
    body: { id: 1, weigh_in_status: "pending", ...NO_WEIGHTS, registered_by_account_id: null }, after: { registrations: { 1: { ...PENDING_IN(HEAVY), registered_by_account_id: null } } },
  },
  { id: "enroll-34", scene: open(), request: enroll({}), status: 422, body: problems(missing("athlete_id", {}), missing("category_id", {})) },
  { id: "enroll-35", scene: open(), request: enroll({ athlete_id: 0, category_id: "x" }), status: 422, body: problems(below("athlete_id", 1, 0), inBody("int_parsing", "category_id", "Tiene que ser un número entero", "x")) },
  ...["table", "weigher", null].map((who, index) => refused(`enroll-${36 + index}`, open(SECRET_ATHLETE), enroll({ athlete_id: 1, category_id: HEAVY }, who))),
  { ...accepted("enroll-39", open(), LIGHT), request: enroll({ athlete_id: 1, category_id: LIGHT }, "chief") },
  { id: "enroll-40", scene: open(), request: enroll("{", null), status: 422, body: BROKEN_JSON },
  accepted("enroll-41", open({ birth_date: "2017-06-01" }, [], { tournaments: [tournament(1, "REGISTRATION_OPEN", { date: "2027-02-14", registration_deadline: NEXT_WEEK })] }), LIGHT),
  { ...accepted("enroll-42", at("WEIGH_IN", {}, [enrolled(1, LIGHT, { weigh_in_status: "DISQUALIFIED", first_weight_kg: 42, second_weight_kg: 41 })]), LIGHT, "pending", 2), before: [withdraw()] },
  accepted("enroll-43", open(), LIGHT),
];

const STATUSES = ["PENDING", "FAILED_FIRST", "SECOND_ALLOWED", "CLEARED", "DISQUALIFIED", "NO_SHOW", "NOT_REQUIRED"];
const several = running(
  ["REGISTRATION_OPEN", "DRAFT", "FINISHED"],
  [
    enrolled(4, LIGHT, { athlete_id: 2 }),
    enrolled(2, HEAVY, { weigh_in_status: "CLEARED", first_weight_kg: 40, second_weight_kg: 41.3, registered_by_account_id: 1 }),
    inNotRequired(1, 2 * IN_SECOND + POOMSAE, { poomsae_absence: "NO_SHOW" }),
    enrolled(3, IN_SECOND + LIGHT, { athlete_id: 2 }),
    inNotRequired(5, POOMSAE),
  ],
  SECRET_ATHLETE, STAFF,
);
const ids = (...values: number[]) => values.map((id) => ({ id }));
const listed = (id: string, query: string, ...found: number[]): Case => ({ id, scene: several, request: listRegistrations(query), status: 200, body: ids(...found) });

const listing: Case[] = [
  {
    id: "registrations-01", scene: several, request: listRegistrations(), status: 200, absent: ["award_delivered"],
    body: [
      { id: 1, category: { id: 2 * IN_SECOND + POOMSAE, tournament_id: 3 } },
      { id: 2, athlete_id: 1, category_id: HEAVY, athlete: SECRET_SHOWN, category: HEAVY_SHOWN, weigh_in_status: "cleared", poomsae_absence: null, first_weight_kg: 40, second_weight_kg: 41.3, registered_by_account_id: 1 },
      { id: 3, athlete: { id: 2, name: "Atleta 2", club: { id: 2, name: "Águila" } }, category: { tournament_id: 2 } },
      { id: 4, athlete_id: 2, category_id: LIGHT, athlete: { id: 2, ci: null, height_cm: null, account_id: null }, category: { id: LIGHT, max_weight: 40 }, weigh_in_status: "pending", ...NO_WEIGHTS, registered_by_account_id: null },
      { id: 5, athlete_id: 1, category_id: POOMSAE, athlete: SECRET_SHOWN, category: POOMSAE_SHOWN, weigh_in_status: "not_required" },
    ],
  },
  listed("registrations-02", "?tournament_id=1", 2, 4, 5),
  listed("registrations-03", `?category_id=${HEAVY}`, 2),
  listed("registrations-04", `?category_id=${LIGHT}&tournament_id=1`, 4),
  listed("registrations-05", `?category_id=${LIGHT}&tournament_id=2`),
  listed("registrations-06", "?category_id=99"),
  listed("registrations-07", "?tournament_id=99"),
  listed("registrations-08", "?tournament_id=2", 3),
  {
    id: "registrations-09",
    scene: at("WEIGH_IN", {}, STATUSES.map((weigh_in_status, index) => enrolled(index + 1, LIGHT, { athlete_id: index + 1, weigh_in_status })), { athletes: STATUSES.map((_, index) => athlete(index + 1, 1)) }),
    request: listRegistrations(), status: 200, body: STATUSES.map((status, index) => ({ id: index + 1, weigh_in_status: status.toLowerCase() })),
  },
  {
    id: "registrations-10", scene: several, request: listRegistrations("", "chief"), status: 200,
    body: [{ id: 1, poomsae_absence: "no_show", ...NO_WEIGHTS }, { id: 2, poomsae_absence: null, first_weight_kg: 40, second_weight_kg: 41.3 }, ...ids(3, 4, 5)],
  },
  ...["table", AWARDS, null].map((who, index) => refused(`registrations-${11 + index}`, several, listRegistrations("", who))),
  { id: "registrations-14", scene: several, request: listRegistrations("", "admin"), status: 200, body: ids(1, 2, 3, 4, 5) },
  {
    id: "registrations-15", scene: several, request: listRegistrations("?tournament_id=x&category_id="), status: 422,
    body: problems(...[["category_id", ""], ["tournament_id", "x"]].map(([field, input]) => ({ type: "int_parsing", loc: ["query", field], msg: "Tiene que ser un número entero", input }))),
  },
  { id: "registrations-17", scene: open({}, [enrolled(1, LIGHT, { athlete_id: 5 })], { athletes: [athlete(5, 3)] }), request: listRegistrations(), status: 200, body: [{ id: 1, athlete: { id: 5, club_id: 3, club: { id: 3, name: "aguila" } } }] },
  { id: "registrations-16", scene: open(), request: listRegistrations(), status: 200, body: [] },
  {
    id: "registrations-18",
    scene: at("IN_PROGRESS", {}, [enrolled(1, LIGHT), enrolled(2, HEAVY, { athlete_id: 2 })], { brackets: [bracket(2, { category_id: LIGHT })] }),
    request: listRegistrations(), status: 200, body: [{ id: 1, category: { id: LIGHT, has_bracket: true } }, { id: 2, category: { id: HEAVY, has_bracket: false } }],
  },
];

const WEIGHED = { weigh_in_status: "CLEARED", first_weight_kg: 40.6, second_weight_kg: 40 };
const WEIGHED_SHOWN = { ...WEIGHED, weigh_in_status: "cleared" };
const heavyInLight = (status = "REGISTRATION_OPEN", values: Row = {}) => at(status, SECRET_ATHLETE, [enrolled(1, LIGHT, values)]);
const unmoved = (values: Row = { weigh_in_status: "PENDING" }, category_id = LIGHT) => ({ registrations: { 1: { athlete_id: 1, category_id, ...values } } });
const moves = (id: string, scene: Scene, category_id: number, weigh_in_status = "pending"): Case => ({
  id, scene, request: changeCategory({ category_id }), status: 200, body: { id: 1, athlete_id: 1, category_id, category: { id: category_id }, weigh_in_status, ...NO_WEIGHTS },
  after: { registrations: { 1: { athlete_id: 1, category_id, weigh_in_status: weigh_in_status.toUpperCase(), ...NO_WEIGHTS } } },
});
const doesNotMove = (id: string, scene: Scene, category_id: number, status: number, body: object, after: Case["after"] = unmoved()): Case => ({ id, scene, request: changeCategory({ category_id }), status, body, after });
const OTHER_MODALITY = detail("El cambio de categoría es dentro de la misma modalidad");
const OTHER_TOURNAMENT = detail("La categoría es de otro torneo");
const twoOpen = running(["REGISTRATION_OPEN", "REGISTRATION_OPEN"], [enrolled(1, LIGHT)], {}, STAFF);

const changing: Case[] = [
  {
    ...moves("changecategory-01", heavyInLight(), HEAVY),
    body: { id: 1, athlete_id: 1, category_id: HEAVY, athlete: SECRET_SHOWN, category: HEAVY_SHOWN, weigh_in_status: "pending", poomsae_absence: null, ...NO_WEIGHTS, registered_by_account_id: null },
  },
  moves("changecategory-02", heavyInLight("WEIGH_IN", WEIGHED), HEAVY),
  { id: "changecategory-03", scene: heavyInLight("WEIGH_IN", WEIGHED), request: changeCategory({ category_id: LIGHT }), status: 200, body: { id: 1, category_id: LIGHT, ...WEIGHED_SHOWN }, after: unmoved(WEIGHED) },
  moves("changecategory-04", at("WEIGH_IN", { birth_date: "2017-01-01" }, [enrolled(1, LIGHT, WEIGHED)]), FESTIVAL, "not_required"),
  moves("changecategory-05", open({}, [inNotRequired(1, FESTIVAL)]), LIGHT),
  moves("changecategory-06", open({}, [inNotRequired(1, FEMALE_POOMSAE)]), POOMSAE, "not_required"),
  doesNotMove("changecategory-07", open({}, [enrolled(1, LIGHT)]), POOMSAE, 422, OTHER_MODALITY),
  doesNotMove("changecategory-08", twoOpen, IN_SECOND + LIGHT, 422, OTHER_TOURNAMENT),
  doesNotMove("changecategory-09", twoOpen, IN_SECOND + POOMSAE, 422, OTHER_TOURNAMENT),
  doesNotMove("changecategory-10", at("WEIGH_IN", {}, [enrolled(1, LIGHT, WEIGHED)]), HEAVY, 422, detail(TOO_LIGHT), unmoved(WEIGHED)),
  doesNotMove("changecategory-11", open({}, [enrolled(1, LIGHT)]), FEMALE_POOMSAE, 422, OTHER_MODALITY),
  { id: "changecategory-12", scene: heavyInLight(), request: changeCategory({ category_id: HEAVY }, "admin", 99), status: 404, body: NO_REGISTRATION, after: unmoved() },
  { id: "changecategory-13", scene: heavyInLight(), request: changeCategory({ category_id: 99 }, "admin", 99), status: 404, body: NO_REGISTRATION },
  doesNotMove("changecategory-14", heavyInLight(), 99, 404, NO_CATEGORY),
  ...["IN_PROGRESS", "FINISHED", "DRAFT"].map((status, index) => doesNotMove(`changecategory-${15 + index}`, heavyInLight(status, WEIGHED), HEAVY, 409, NOT_OPEN, unmoved(WEIGHED))),
  moves("changecategory-18", heavyInLight("OVERDUE", WEIGHED), HEAVY),
  doesNotMove("changecategory-19", heavyInLight("IN_PROGRESS"), 99, 409, NOT_OPEN),
  doesNotMove("changecategory-20", heavyInLight("IN_PROGRESS"), LIGHT, 409, NOT_OPEN),
  moves("changecategory-21", heavyInLight("WEIGH_IN", { weigh_in_status: "DISQUALIFIED", first_weight_kg: 43, second_weight_kg: 42 }), HEAVY),
  { id: "changecategory-22", scene: heavyInLight("REGISTRATION_OPEN", { registered_by_account_id: 1 }), request: changeCategory({ category_id: HEAVY }), status: 200, body: { category_id: HEAVY, registered_by_account_id: 1 }, after: { registrations: { 1: { category_id: HEAVY, registered_by_account_id: 1 } } } },
  {
    id: "changecategory-23", scene: at("WEIGH_IN", SECRET_ATHLETE, [enrolled(1, LIGHT, { athlete_id: 2, ...WEIGHED }), enrolled(2, LIGHT, WEIGHED)]), request: changeCategory({ category_id: HEAVY }, "admin", 2), status: 200,
    body: { id: 2, athlete_id: 1, category_id: HEAVY }, after: { registrations: { 1: { athlete_id: 2, category_id: LIGHT, ...WEIGHED }, 2: { athlete_id: 1, ...PENDING_IN(HEAVY) } } },
  },
  { id: "changecategory-24", scene: heavyInLight(), request: changeCategory({}), status: 422, body: problems(missing("category_id", {})) },
  { id: "changecategory-25", scene: heavyInLight(), request: changeCategory({ category_id: 0 }, "admin", "abc"), status: 422, body: problems(badPathId("registration_id", "abc"), below("category_id", 1, 0)) },
  ...["table", "weigher", null].map((who, index) => refused(`changecategory-${26 + index}`, heavyInLight(), changeCategory({ category_id: HEAVY }, who), unmoved())),
  { ...moves("changecategory-29", heavyInLight(), HEAVY), request: changeCategory({ category_id: HEAVY }, "chief") },
  { id: "changecategory-30", scene: heavyInLight(), request: changeCategory("{", null), status: 422, body: BROKEN_JSON },
  { ...moves("changecategory-31", heavyInLight(), HEAVY), request: changeCategory({ category_id: HEAVY, athlete_id: 2 }) },
];

const stays = (id: string, status: string): Case => ({ id, scene: heavyInLight(status, WEIGHED), request: withdraw(), status: 409, body: NOT_OPEN, after: unmoved(WEIGHED) });
const leaves = (id: string, scene: Scene, who = "admin"): Case => ({ id, scene, request: withdraw(1, who), status: 204 });

const twoInLightAndPoomsae = at("WEIGH_IN", {}, [enrolled(1, LIGHT, { athlete_id: 2, ...WEIGHED }), inNotRequired(2, POOMSAE), enrolled(3, LIGHT)]);

const withdrawing: Case[] = [
  leaves("withdraw-01", heavyInLight()),
  { id: "withdraw-02", scene: twoInLightAndPoomsae, before: [withdraw(3)], request: withdraw(3), status: 404, body: NO_REGISTRATION },
  leaves("withdraw-03", heavyInLight("WEIGH_IN", WEIGHED)),
  leaves("withdraw-04", heavyInLight("OVERDUE")),
  stays("withdraw-05", "DRAFT"),
  stays("withdraw-06", "IN_PROGRESS"),
  stays("withdraw-07", "FINISHED"),
  { id: "withdraw-08", scene: heavyInLight(), request: withdraw(99), status: 404, body: NO_REGISTRATION, after: unmoved() },
  {
    ...leaves("withdraw-09", twoInLightAndPoomsae), request: withdraw(3),
    after: { registrations: { 1: { athlete_id: 2, category_id: LIGHT, ...WEIGHED }, 2: { athlete_id: 1, category_id: POOMSAE } } },
  },
  ...["table", "weigher", null].map((who, index) => refused(`withdraw-${10 + index}`, heavyInLight(), withdraw(1, who), unmoved())),
  leaves("withdraw-13", heavyInLight(), "chief"),
  { id: "withdraw-14", scene: heavyInLight(), request: withdraw("abc"), status: 422, body: problems(badPathId("registration_id", "abc")), after: unmoved() },
];

export const registrations = [...enrolling, ...listing, ...changing, ...withdrawing];
