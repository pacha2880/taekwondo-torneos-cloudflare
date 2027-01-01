import { badGender, FAMILY, HALF_EMOJI, PRIVATE, SECRET_SHOWN, secretScene, weigherScene } from "./athletes.ts";
import { BROKEN_JSON, badCi, ciAndDeclaration, CI_TAKEN, empty, FORBIDDEN, MISSING_TOKEN, NO_ATHLETE, NO_CLUB, neitherCiNorDeclaration, notPositiveWeight, notText, notYesOrNo, problems, tooHeavyForAPerson } from "./errors.ts";
import { editAthlete, listCategories } from "./requests.ts";
import { athlete, type Case, category, detail, NOW_STORED, points, ranking, registration, type Row, type Scene, scene, tournament, twoFighters } from "./scene.ts";

export const NEXT_WEEK = "2026-11-22 14:00:00.000000";
const NO_LISTS = { similar_athlete_ids: [], moved_registrations: [], withdrawn_category_ids: [] };
const SECRET_STORED = { name: "Mateo Quispe", ci: "7654321-1A", birth_date: "2013-03-07", gender: "MALE", grade: "KUP_10", weight_kg: 41.3, height_cm: 163, club_id: 1, account_id: 1 };
const edited = (id: string, body: object, stored: Row, shown: object = stored): Case => ({
  id, scene: secretScene, request: editAthlete(body), status: 200, body: { ...SECRET_SHOWN, ...NO_LISTS, ...shown }, after: { athletes: { 1: { ...SECRET_STORED, ...stored } } },
});
const withAnother = (changes: Row): Scene => ({ ...secretScene, athletes: [...secretScene.athletes!, { ...athlete(2, 2, "Ana Pérez"), ...changes }] });
const secretUnchanged = { athletes: { 1: SECRET_STORED } };
const refusedForItsFields = (id: string, body: object, ...found: object[]): Case => ({ id, scene: secretScene, request: editAthlete(body), status: 422, body: problems(...found), after: secretUnchanged });
const ALL_NULL = { name: null, ci: null, birth_date: null, gender: null, grade: null, weight_kg: null, height_cm: null, club_id: null };
const ALL_CHANGED = { name: "Ana Pérez", ci: "1234567", birth_date: "2012-03-14", weight_kg: 38.5, height_cm: 152, club_id: 2 };

const editing: Case[] = [
  edited("editathlete-01", {}, {}),
  refusedForItsFields("editathlete-02", { ...ALL_NULL, has_no_ci: null }, neitherCiNorDeclaration()),
  refusedForItsFields("editathlete-03", { ci: "" }, neitherCiNorDeclaration("")),
  refusedForItsFields("editathlete-29", { name: "Otro", ci: null, has_no_ci: false }, neitherCiNorDeclaration()),
  { ...edited("editathlete-30", { ...ALL_NULL, has_no_ci: true }, { ci: null, height_cm: null }), absent: ["has_no_ci"] },
  edited("editathlete-31", { ci: "  ", has_no_ci: true }, { ci: null }),
  edited("editathlete-32", { has_no_ci: true }, { ci: null }),
  refusedForItsFields("editathlete-33", { ci: "1234567", has_no_ci: true }, ciAndDeclaration("1234567")),
  edited("editathlete-34", { ci: "1234567", has_no_ci: false }, { ci: "1234567" }),
  edited("editathlete-35", { has_no_ci: false }, {}),
  { id: "editathlete-36", scene: withAnother({}), request: editAthlete({ name: "Otra", has_no_ci: false }, { id: 2 }), status: 200, body: { id: 2, name: "Otra", ci: null }, after: { athletes: { 2: { name: "Otra", ci: null } } } },
  refusedForItsFields("editathlete-37", { has_no_ci: "quizás" }, notYesOrNo("quizás")),
  refusedForItsFields("editathlete-38", { ci: "1234", has_no_ci: true }, badCi("1234")),
  refusedForItsFields("editathlete-39", { name: "", ci: null, weight_kg: 0 }, empty("name", ""), neitherCiNorDeclaration(), notPositiveWeight(0)),
  refusedForItsFields("editathlete-40", { ci: 1234567, has_no_ci: [] }, notText("ci", 1234567), notYesOrNo([], "bool_type")),
  edited("editathlete-04", { ...ALL_CHANGED, gender: "female", grade: "dan" }, { ...ALL_CHANGED, gender: "FEMALE", grade: "DAN" }, { ...ALL_CHANGED, gender: "female", grade: "dan", club: { id: 2, name: "Águila" } }),
  edited("editathlete-05", { name: "  Mateo  Rojas " }, { name: "Mateo  Rojas" }),
  edited("editathlete-06", { ci: "7654321-1a" }, {}),
  { id: "editathlete-23", scene: secretScene, request: editAthlete({ name: "Otro", weight_kg: 0 }), status: 422, body: problems(notPositiveWeight(0)), after: secretUnchanged },
  edited("editathlete-24", { weight_kg: 0.1 }, { weight_kg: 0.1 }),
  edited("editathlete-25", { weight_kg: 300 }, { weight_kg: 300 }),
  { id: "editathlete-26", scene: secretScene, request: editAthlete({ name: "Otro", weight_kg: 300.1 }), status: 422, body: problems(tooHeavyForAPerson(300.1)), after: secretUnchanged },
  { id: "editathlete-27", scene: secretScene, request: editAthlete({ weight_kg: 300.15 }), status: 422, body: problems(tooHeavyForAPerson(300.15)), after: secretUnchanged },
  { id: "editathlete-28", scene: { ...secretScene, athletes: [{ ...secretScene.athletes![0]!, weight_kg: 400 }] }, request: editAthlete({ name: "Otro" }), status: 200, body: { name: "Otro", weight_kg: 400 }, after: { athletes: { 1: { name: "Otro", weight_kg: 400 } } } },
  { id: "editathlete-07", scene: withAnother({ ci: "1234567-1B" }), request: editAthlete({ name: "Otro", ci: "1234567-1b" }), status: 409, body: CI_TAKEN, after: secretUnchanged },
  { id: "editathlete-08", scene: secretScene, request: editAthlete({ name: "Otro", club_id: 99 }), status: 404, body: NO_CLUB, after: secretUnchanged },
  { id: "editathlete-09", scene: withAnother({ ci: "1234567" }), request: editAthlete({ club_id: 99, ci: "1234567" }), status: 404, body: NO_CLUB },
  { id: "editathlete-10", scene: secretScene, request: editAthlete({ club_id: 99 }, { id: 99 }), status: 404, body: NO_ATHLETE },
  { id: "editathlete-11", scene: secretScene, request: editAthlete({ name: "" }, { id: 99 }), status: 422, body: problems(empty("name", "")) },
  edited("editathlete-12", { account_id: null, id: 9 }, {}),
  {
    id: "editathlete-13", scene: secretScene, request: editAthlete({ ci: "1234", gender: "otro" }, { id: "abc", query: "?confirm_withdrawal=si" }), status: 422,
    body: problems({ type: "int_parsing", loc: ["path", "athlete_id"], msg: "Tiene que ser un número entero", input: "abc" }, { type: "bool_parsing", loc: ["query", "confirm_withdrawal"], msg: "Tiene que ser true o false", input: "si" }, badCi("1234"), badGender("otro")),
  },
  { id: "editathlete-14", scene: secretScene, request: editAthlete({ name: "Otro" }, { who: "table" }), status: 403, body: FORBIDDEN, absent: PRIVATE, after: secretUnchanged },
  { id: "editathlete-22", scene: weigherScene, request: editAthlete({ name: "Otro" }, { who: "weigher" }), status: 403, body: FORBIDDEN, absent: PRIVATE, after: secretUnchanged },
  { id: "editathlete-15", scene: secretScene, request: editAthlete({ name: "Otro" }, { who: null }), status: 401, body: MISSING_TOKEN, absent: PRIVATE, after: secretUnchanged },
  { id: "editathlete-16", scene: secretScene, request: editAthlete({ height_cm: 164 }, { who: "chief" }), status: 200, body: { ...SECRET_SHOWN, height_cm: 164 } },
  { id: "editathlete-17", scene: withAnother({ birth_date: "2013-03-07" }), request: editAthlete({ name: "ana perez" }), status: 200, body: { name: "ana perez", similar_athlete_ids: [2] } },
  { id: "editathlete-18", scene: withAnother({ name: "Mateo Quispe", birth_date: "2013-03-07", ci: "1234567" }), request: editAthlete({ has_no_ci: true }), status: 200, body: { ci: null, similar_athlete_ids: [2] } },
  { id: "editathlete-19", scene: twoFighters(points(1)), before: [ranking(), editAthlete({ name: "Otro", club_id: 3 })], request: ranking(), status: 200, body: [{ club_id: 3, club_name: "aguila" }, { club_id: 2 }] },
  { id: "editathlete-20", scene: secretScene, request: editAthlete("{", { who: null }), status: 422, body: BROKEN_JSON },
  { id: "editathlete-21", scene: secretScene, request: editAthlete({ name: HALF_EMOJI, ci: HALF_EMOJI }), status: 422, body: problems(notText("name", HALF_EMOJI), notText("ci", HALF_EMOJI)), after: secretUnchanged },
];

const CONFIRMED = { query: "?confirm_withdrawal=true" };
export const LIGHT = 1, HEAVY = 2, FEMALE = 3, POOMSAE = 4, FEMALE_POOMSAE = 5, FESTIVAL = 6;
export const IN_SECOND = 10;
const offeredBy = (id: number): Row[] => {
  const offset = (id - 1) * IN_SECOND;
  const own = { tournament_id: id, grade_group_id: id, age_division_id: id * 2 };
  const anyWeight = { ...own, max_weight: null, weight_label: "Todos los pesos" };
  const poomsae = { ...anyWeight, discipline: "POOMSAE", weight_position: null };
  return [
    category(offset + LIGHT, own), category(offset + HEAVY, { ...own, min_weight: 40.1, max_weight: null, weight_label: "Más de 40 kg", weight_position: 1 }), category(offset + FEMALE, { ...anyWeight, gender: "FEMALE" }),
    category(offset + POOMSAE, poomsae), category(offset + FEMALE_POOMSAE, { ...poomsae, gender: "FEMALE" }), category(offset + FESTIVAL, { ...anyWeight, grade_group_id: null, age_division_id: id * 2 - 1, age_label: "Festival", min_age: 0, max_age: 9 }),
  ];
};
export const running = (statuses: string[], registrations: Row[], changes: Row = {}, more: Scene = {}): Scene =>
  scene({
    ...FAMILY,
    tournaments: statuses.map((status, index) => tournament(index + 1, status === "OVERDUE" ? "REGISTRATION_OPEN" : status, { registration_deadline: status === "REGISTRATION_OPEN" ? NEXT_WEEK : NOW_STORED })),
    age_divisions: statuses.flatMap((_, index) => [{ id: index * 2 + 1, tournament_id: index + 1, position: 0, name: "Festival", from_age: 0 }, { id: index * 2 + 2, tournament_id: index + 1, position: 1, name: "Cadete", from_age: 10 }]),
    grade_groups: statuses.map((_, index) => ({ id: index + 1, tournament_id: index + 1, position: 0, name: "Única", from_grade: "KUP_10", poomsae_min_gold: null, poomsae_min_silver: null, poomsae_min_bronze: null })),
    categories: statuses.flatMap((_, index) => offeredBy(index + 1)),
    athletes: [{ ...athlete(1, 1), ...changes }, athlete(2, 2)],
    registrations, ...more,
  });
export const enrolled = (id: number, category_id: number, values: Row = {}): Row => registration(id, { athlete_id: 1, category_id, weigh_in_status: "PENDING", ...values });
const weighed = { weigh_in_status: "CLEARED", first_weight_kg: 40.6, second_weight_kg: 40 };
const inLight = (status: string, values: Row = {}, changes: Row = {}) => running([status], [enrolled(1, LIGHT, values)], changes);

const needsConfirmation = (...places: string[]) =>
  detail(`Este cambio retira al atleta de: ${places.join(", ")}. Hay que confirmar para continuar: pasa a la categoría de la misma modalidad del torneo donde encaje o, si no encaja en ninguna, se lo retira`);
const locked = (tournamentId: number) => detail(`No se puede hacer este cambio: el atleta dejaría de encajar en su categoría del torneo «Copa ${tournamentId}»`);
const LIGHT_PLACE = "Única · Cadete · Masculino · Hasta 40 kg (Copa 1)";
const POOMSAE_PLACE = "Poomsae · Única · Cadete · Masculino (Copa 1)";
const gained = { weight_kg: 40.1 };
const sameAthlete = { athletes: { 1: { weight_kg: 40, name: "Atleta 1" } } };
const moved = (...registrations: [registration_id: number, category_id: number][]) => ({ moved_registrations: registrations.map(([registration_id, category_id]) => ({ registration_id, category_id })), withdrawn_category_ids: [] });
const stays = (category_id: number, values: Row = weighed) => ({ category_id, ...values });
const passes = (category_id: number, weigh_in_status = "PENDING") => ({ category_id, weigh_in_status, first_weight_kg: null, second_weight_kg: null });

const refitting: Case[] = [
  { id: "refit-01", scene: inLight("REGISTRATION_OPEN"), request: editAthlete({ ...gained, name: "Otro" }), status: 409, body: needsConfirmation(LIGHT_PLACE), after: { ...sameAthlete, registrations: { 1: stays(LIGHT, {}) } } },
  { id: "refit-02", scene: inLight("REGISTRATION_OPEN"), request: editAthlete({ ...gained, name: "Otro" }, CONFIRMED), status: 200, body: { name: "Otro", ...gained, ...moved([1, HEAVY]) }, after: { athletes: { 1: gained }, registrations: { 1: passes(HEAVY) } } },
  { id: "refit-03", scene: inLight("WEIGH_IN", weighed), request: editAthlete(gained, CONFIRMED), status: 200, body: moved([1, HEAVY]), after: { registrations: { 1: passes(HEAVY) } } },
  { id: "refit-04", scene: inLight("OVERDUE", weighed), request: editAthlete(gained, CONFIRMED), status: 200, body: moved([1, HEAVY]), after: { registrations: { 1: passes(HEAVY) } } },
  { id: "refit-05", scene: inLight("IN_PROGRESS", weighed), request: editAthlete(gained), status: 409, body: locked(1), after: { ...sameAthlete, registrations: { 1: stays(LIGHT) } } },
  { id: "refit-06", scene: inLight("IN_PROGRESS", weighed), request: editAthlete(gained, CONFIRMED), status: 409, body: locked(1), after: { ...sameAthlete, registrations: { 1: stays(LIGHT) } } },
  { id: "refit-07", scene: inLight("FINISHED", weighed), request: editAthlete(gained, CONFIRMED), status: 200, body: { ...gained, ...moved() }, after: { registrations: { 1: stays(LIGHT) } } },
  { id: "refit-08", scene: inLight("DRAFT"), request: editAthlete(gained), status: 200, body: { ...gained, ...moved() }, after: { registrations: { 1: stays(LIGHT, {}) } } },
  { id: "refit-09", scene: inLight("WEIGH_IN", weighed), request: editAthlete({ weight_kg: 38 }), status: 200, body: { weight_kg: 38, ...moved() }, after: { registrations: { 1: stays(LIGHT) } } },
  { id: "refit-10", scene: inLight("REGISTRATION_OPEN", {}, { weight_kg: 60 }), request: editAthlete({ name: "Otro", height_cm: 170 }), status: 200, body: { name: "Otro", ...moved() }, after: { registrations: { 1: stays(LIGHT, {}) } } },
  { id: "refit-11", scene: inLight("REGISTRATION_OPEN", {}, { weight_kg: 60 }), request: editAthlete({ weight_kg: "60.0", gender: "male", grade: "kup_10", birth_date: "2014-01-01" }), status: 200, body: moved(), after: { registrations: { 1: stays(LIGHT, {}) } } },
  { id: "refit-12", scene: inLight("REGISTRATION_OPEN", {}, { birth_date: "2020-01-01" }), request: editAthlete({ weight_kg: 39 }), status: 409, body: needsConfirmation(LIGHT_PLACE), after: sameAthlete },
  {
    id: "refit-13", scene: running(["WEIGH_IN"], [enrolled(1, POOMSAE, { weigh_in_status: "NOT_REQUIRED" }), enrolled(2, LIGHT, weighed)]), request: editAthlete({ gender: "female" }, CONFIRMED), status: 200,
    body: { gender: "female", ...moved([2, FEMALE], [1, FEMALE_POOMSAE]) }, after: { registrations: { 1: passes(FEMALE_POOMSAE, "NOT_REQUIRED"), 2: passes(FEMALE) } },
  },
  { id: "refit-14", scene: running(["WEIGH_IN"], [enrolled(1, POOMSAE, { weigh_in_status: "NOT_REQUIRED" }), enrolled(2, LIGHT)]), request: editAthlete({ gender: "female" }), status: 409, body: needsConfirmation(LIGHT_PLACE, POOMSAE_PLACE) },
  {
    id: "refit-15", scene: running(["REGISTRATION_OPEN"], [enrolled(1, LIGHT), enrolled(2, POOMSAE, { weigh_in_status: "NOT_REQUIRED" })]), request: editAthlete({ birth_date: "2017-01-01" }, CONFIRMED), status: 200,
    body: { ...moved([1, FESTIVAL]), withdrawn_category_ids: [POOMSAE] }, after: { registrations: { 1: passes(FESTIVAL, "NOT_REQUIRED") } },
  },
  { id: "refit-16", scene: running(["REGISTRATION_OPEN"], [enrolled(1, FESTIVAL, { weigh_in_status: "NOT_REQUIRED" })], { birth_date: "2017-01-01" }), request: editAthlete({ birth_date: "2016-12-31" }, CONFIRMED), status: 200, body: moved([1, LIGHT]), after: { registrations: { 1: passes(LIGHT) } } },
  { id: "refit-17", scene: running(["REGISTRATION_OPEN"], [enrolled(1, LIGHT)]), request: editAthlete({ birth_date: "2027-01-01" }, CONFIRMED), status: 200, body: { birth_date: "2027-01-01", moved_registrations: [], withdrawn_category_ids: [LIGHT] } },
  { id: "refit-31", scene: running(["REGISTRATION_OPEN"], [enrolled(1, LIGHT)]), before: [editAthlete({ birth_date: "2027-01-01" }, CONFIRMED)], request: listCategories("?has_registrants=true", "admin"), status: 200, body: [] },
  {
    id: "refit-18",
    scene: running(["REGISTRATION_OPEN"], [enrolled(1, 1)], {}, {
      grade_groups: ["KUP_10", "KUP_5"].map((from_grade, position) => ({ id: position + 1, tournament_id: 1, position, name: `Grupo ${position}`, from_grade, poomsae_min_gold: null, poomsae_min_silver: null, poomsae_min_bronze: null })),
      categories: [category(1), category(2, { grade_group_id: 2 })],
    }),
    request: editAthlete({ grade: "kup_5" }, CONFIRMED), status: 200, body: { grade: "kup_5", ...moved([1, 2]) }, after: { registrations: { 1: passes(2) } },
  },
  {
    id: "refit-19", scene: running(["REGISTRATION_OPEN", "WEIGH_IN"], [enrolled(1, IN_SECOND + LIGHT), enrolled(2, LIGHT)]), request: editAthlete(gained, CONFIRMED), status: 200,
    body: moved([2, HEAVY], [1, IN_SECOND + HEAVY]), after: { registrations: { 1: passes(IN_SECOND + HEAVY), 2: passes(HEAVY) } },
  },
  { id: "refit-20", scene: running(["REGISTRATION_OPEN", "IN_PROGRESS"], [enrolled(1, LIGHT), enrolled(2, IN_SECOND + LIGHT)]), request: editAthlete(gained, CONFIRMED), status: 409, body: locked(2), after: { ...sameAthlete, registrations: { 1: stays(LIGHT, {}) } } },
  { id: "refit-32", scene: running(["REGISTRATION_OPEN", "IN_PROGRESS"], [enrolled(1, LIGHT), enrolled(2, IN_SECOND + LIGHT)]), request: editAthlete(gained), status: 409, body: locked(2) },
  { id: "refit-21", scene: running(["FINISHED", "REGISTRATION_OPEN"], [enrolled(1, LIGHT, weighed), enrolled(2, IN_SECOND + LIGHT)]), request: editAthlete(gained, CONFIRMED), status: 200, body: moved([2, IN_SECOND + HEAVY]), after: { registrations: { 1: stays(LIGHT), 2: passes(IN_SECOND + HEAVY) } } },
  { id: "refit-22", scene: running(["IN_PROGRESS", "IN_PROGRESS"], [enrolled(1, IN_SECOND + LIGHT), enrolled(2, LIGHT)]), request: editAthlete(gained), status: 409, body: locked(1) },
  { id: "refit-23", scene: running(["REGISTRATION_OPEN"], [enrolled(1, LIGHT)], {}, { athletes: [athlete(1, 1), { ...athlete(2, 2), ci: "1234567" }] }), request: editAthlete({ ...gained, ci: "1234567" }, CONFIRMED), status: 409, body: CI_TAKEN, after: { ...sameAthlete, registrations: { 1: stays(LIGHT, {}) } } },
  { id: "refit-24", scene: inLight("WEIGH_IN", { weigh_in_status: "DISQUALIFIED", first_weight_kg: 43, second_weight_kg: 42 }), request: editAthlete({ weight_kg: 42 }, CONFIRMED), status: 200, body: moved([1, HEAVY]), after: { registrations: { 1: passes(HEAVY) } } },
  { id: "refit-25", scene: inLight("WEIGH_IN", weighed), request: editAthlete({ weight_kg: 38 }, CONFIRMED), status: 200, body: moved(), after: { registrations: { 1: stays(LIGHT) } } },
  { id: "refit-26", scene: running(["WEIGH_IN"], [enrolled(1, LIGHT), enrolled(2, LIGHT, { athlete_id: 2, ...weighed })]), request: editAthlete(gained, CONFIRMED), status: 200, body: moved([1, HEAVY]), after: { registrations: { 2: { athlete_id: 2, ...stays(LIGHT) } } } },
  { id: "refit-27", scene: inLight("IN_PROGRESS", weighed), request: editAthlete({ weight_kg: 38 }), status: 200, body: { weight_kg: 38, ...moved() }, after: { registrations: { 1: stays(LIGHT) } } },
  { id: "refit-28", scene: inLight("REGISTRATION_OPEN", { registered_by_account_id: 1 }), request: editAthlete(gained, CONFIRMED), status: 200, body: moved([1, HEAVY]), after: { registrations: { 1: { ...passes(HEAVY), registered_by_account_id: 1 } } } },
  { id: "refit-29", scene: inLight("REGISTRATION_OPEN"), request: editAthlete(gained, { query: "?confirm_withdrawal=no" }), status: 409, body: needsConfirmation(LIGHT_PLACE), after: sameAthlete },
  { id: "refit-30", scene: inLight("REGISTRATION_OPEN"), request: editAthlete({ birth_date: "2014-12-31" }), status: 200, body: { birth_date: "2014-12-31", ...moved() }, after: { registrations: { 1: stays(LIGHT, {}) } } },
];

export const athleteUpdates = [...editing, ...refitting];
