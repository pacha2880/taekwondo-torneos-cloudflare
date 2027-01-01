import { FESTIVAL, POOMSAE, weigherOnly } from "./categories.ts";
import { above, BROKEN_JSON, badCi, below, ciAndDeclaration, CI_TAKEN, empty, FORBIDDEN, inBody, missing, MISSING_TOKEN, NO_ATHLETE, NO_CLUB, NO_TOURNAMENT, neitherCiNorDeclaration, notPositiveWeight, notText, notYesOrNo, problems, tooHeavyForAPerson } from "./errors.ts";
import { createAthlete, listAthletes, seeAthlete, seeWhereFits } from "./requests.ts";
import { athlete, bracket, type Case, category, registration, type Request, type Row, type Scene, scene, tournament } from "./scene.ts";

export const HALF_EMOJI = "\ud800";
export const FAMILY = { accounts: [{ id: 1, firebase_uid: "familia-inventada", email: "familia@example.com", name: "Familia inventada", is_active: 1, created_at: "2026-01-01 00:00:00.000000" }] };
const GRADES = ["kup_10", "kup_9", "kup_8", "kup_7", "kup_6", "kup_5", "kup_4", "kup_3", "kup_2", "kup_1", "dan"].map((grade) => `'${grade}'`);
export const badGrade = (input: unknown) =>
  inBody("enum", "grade", `Tiene que ser uno de: ${GRADES.slice(0, -1).join(", ")} o 'dan'`, input, { expected: `${GRADES.slice(0, -1).join(", ")} or 'dan'` });
export const badGender = (input: unknown) => inBody("enum", "gender", "Tiene que ser uno de: 'male' o 'female'", input, { expected: "'male' or 'female'" });
export const badWeight = (input: unknown) => inBody("value_error", "weight_kg", "El peso tiene que ser un número finito con un decimal como máximo", input, { error: {} });

const secret: Row = { ...athlete(1, 1, "Mateo Quispe"), ci: "7654321-1A", birth_date: "2013-03-07", weight_kg: 41.3, height_cm: 163, account_id: 1 };
export const secretScene = scene({ ...FAMILY, athletes: [secret] });
export const PRIVATE = ["Mateo", "7654321", "2013-03-07", "41.3", "163"];
export const SECRET_SHOWN = {
  id: 1, name: "Mateo Quispe", ci: "7654321-1A", birth_date: "2013-03-07", gender: "male", grade: "kup_10", weight_kg: 41.3, height_cm: 163, club_id: 1, account_id: 1, club: { id: 1, name: "Zorros" },
};

const SENT = { name: "Ana Pérez", birth_date: "2012-03-14", gender: "female", grade: "kup_6", weight_kg: 38.5, club_id: 2 };
const SHOWN = { ...SENT, id: 2, ci: null, height_cm: null, account_id: null, club: { id: 2, name: "Águila" }, similar_athlete_ids: [], moved_registrations: [], withdrawn_category_ids: [] };
const STORED = { ...SENT, gender: "FEMALE", grade: "KUP_6", ci: null, height_cm: null, account_id: null };
const existing = (changes: Row = {}): Scene => scene({ athletes: [{ ...athlete(1, 1), ...changes }] });
const DECLARED = { ...SENT, has_no_ci: true };
const create = (changes: object = {}) => createAthlete({ ...("ci" in changes ? SENT : DECLARED), ...changes });

const created = (id: string, changes: object, shown: Row, from = existing()): Case => ({ id, scene: from, request: create(changes), status: 201, body: { ...SHOWN, ...shown }, after: { athletes: { 2: { ...STORED, ...shown } } } });
const rejected = (id: string, changes: object, ...found: object[]): Case => ({ id, scene: existing(), request: create(changes), status: 422, body: problems(...found) });
const withCi = (id: string, ci: string, stored: string, from = existing()) => created(id, { ci }, { ci: stored }, from);
const ODD = { name: "", ci: "1234", birth_date: "2026-02-30", gender: "MALE", grade: "kup_11", weight_kg: "x", height_cm: 1.5, club_id: "uno" };
const REQUIRED = ["name", "birth_date", "gender", "grade", "weight_kg", "club_id"];

const creating: Case[] = [
  created("newathlete-01", { ci: "1234567", height_cm: 152 }, { ci: "1234567", height_cm: 152 }),
  created("newathlete-02", {}, {}),
  created("newathlete-03", { name: "  Ana   Pérez " }, { name: "Ana   Pérez" }),
  withCi("newathlete-04", " 1234567-1a ", "1234567-1A"),
  created("newathlete-05", { ci: "   ", has_no_ci: true }, { ci: null }),
  rejected("newathlete-06", { ci: "1234" }, badCi("1234")),
  withCi("newathlete-07", "12345", "12345"),
  withCi("newathlete-08", "123456789-ZZ", "123456789-ZZ"),
  rejected("newathlete-09", { ci: "1234567890" }, badCi("1234567890")),
  rejected("newathlete-10", { ci: "1234567-A" }, badCi("1234567-A")),
  rejected("newathlete-11", { ci: "1234567-1AB" }, badCi("1234567-1AB")),
  rejected("newathlete-12", { ci: "1234567 LP" }, badCi("1234567 LP")),
  rejected("newathlete-13", { ci: 1234567 }, notText("ci", 1234567)),
  { id: "newathlete-14", scene: existing({ ci: "1234567" }), request: create({ ci: "1234567" }), status: 409, body: CI_TAKEN },
  { id: "newathlete-15", scene: existing({ ci: "1234567-1A" }), request: create({ ci: " 1234567-1a " }), status: 409, body: CI_TAKEN },
  withCi("newathlete-16", "1234567-1B", "1234567-1B", existing({ ci: "1234567-1A" })),
  created("newathlete-17", { ci: "", has_no_ci: true }, { ci: null }),
  { ...created("newathlete-46", { ci: null, has_no_ci: true }, { ci: null }), absent: ["has_no_ci"] },
  rejected("newathlete-47", { ci: null }, neitherCiNorDeclaration()),
  rejected("newathlete-48", { ci: "   ", has_no_ci: false }, neitherCiNorDeclaration("   ")),
  { id: "newathlete-49", scene: existing(), request: createAthlete(SENT), status: 422, body: problems(neitherCiNorDeclaration()), count: { athletes: 1 } },
  rejected("newathlete-50", { has_no_ci: null }, neitherCiNorDeclaration()),
  rejected("newathlete-51", { ci: " 1234567 ", has_no_ci: true }, ciAndDeclaration(" 1234567 ")),
  created("newathlete-52", { ci: "1234567", has_no_ci: false }, { ci: "1234567" }),
  rejected("newathlete-53", { has_no_ci: "quizás" }, notYesOrNo("quizás")),
  rejected("newathlete-54", { ci: "1234", has_no_ci: true }, badCi("1234")),
  rejected("newathlete-55", { name: "", ci: "", weight_kg: 0 }, empty("name", ""), neitherCiNorDeclaration(""), notPositiveWeight(0)),
  rejected("newathlete-56", { ci: 1234567, has_no_ci: [] }, notText("ci", 1234567), notYesOrNo([], "bool_type")),
  created("newathlete-57", { has_no_ci: "yes" }, {}),
  { id: "newathlete-18", scene: existing(), request: create({ club_id: 99 }), status: 404, body: NO_CLUB },
  { id: "newathlete-19", scene: existing({ ci: "1234567" }), request: create({ club_id: 99, ci: "1234567" }), status: 404, body: NO_CLUB },
  created("newathlete-20", { height_cm: 250 }, { height_cm: 250 }),
  created("newathlete-36", { height_cm: "50" }, { height_cm: 50 }),
  rejected("newathlete-21", { height_cm: 49 }, below("height_cm", 50, 49)),
  rejected("newathlete-22", { height_cm: 251 }, above("height_cm", 250, 251)),
  rejected("newathlete-23", { weight_kg: 40.05 }, badWeight(40.05)),
  rejected("newathlete-41", { weight_kg: 0 }, notPositiveWeight(0)),
  created("newathlete-42", { weight_kg: 0.1 }, { weight_kg: 0.1 }),
  created("newathlete-43", { weight_kg: 300 }, { weight_kg: 300 }),
  rejected("newathlete-44", { weight_kg: 300.1 }, tooHeavyForAPerson(300.1)),
  rejected("newathlete-45", { weight_kg: 300.15 }, tooHeavyForAPerson(300.15)),
  { id: "newathlete-24", scene: existing(), request: createAthlete({}), status: 422, body: problems(missing("name", {}), neitherCiNorDeclaration(), ...REQUIRED.slice(1).map((field) => missing(field, {}))) },
  rejected(
    "newathlete-25", ODD,
    empty("name", ""), badCi("1234"), inBody("date_from_datetime_parsing", "birth_date", "Tiene que ser una fecha AAAA-MM-DD", "2026-02-30"), badGender("MALE"), badGrade("kup_11"),
    inBody("float_parsing", "weight_kg", "Tiene que ser un número", "x"), inBody("int_from_float", "height_cm", "Tiene que ser un número entero", 1.5), inBody("int_parsing", "club_id", "Tiene que ser un número entero", "uno"),
  ),
  rejected(
    "newathlete-26", Object.fromEntries([...Object.keys(ODD), "has_no_ci"].map((field) => [field, null])),
    notText("name", null), neitherCiNorDeclaration(), inBody("date_type", "birth_date", "Tiene que ser una fecha AAAA-MM-DD", null), badGender(null), badGrade(null),
    inBody("float_type", "weight_kg", "Tiene que ser un número", null), inBody("int_type", "club_id", "Tiene que ser un número entero", null),
  ),
  rejected("newathlete-27", { club_id: 0 }, below("club_id", 1, 0)),
  { ...created("newathlete-28", { id: 9, account_id: 1 }, {}), scene: { ...existing(), ...FAMILY } },
  { id: "newathlete-29", scene: existing(), request: createAthlete(DECLARED, "table"), status: 403, body: FORBIDDEN },
  { id: "newathlete-30", scene: existing(), request: createAthlete(DECLARED, null), status: 401, body: MISSING_TOKEN },
  { id: "newathlete-31", scene: existing(), request: createAthlete(DECLARED, "chief"), status: 201, body: SHOWN },
  { id: "newathlete-40", scene: { ...existing(), ...weigherOnly }, request: createAthlete(DECLARED, "weigher"), status: 403, body: FORBIDDEN },
  rejected("newathlete-32", { name: HALF_EMOJI }, notText("name", HALF_EMOJI)),
  rejected("newathlete-33", { ci: HALF_EMOJI }, notText("ci", HALF_EMOJI)),
  { id: "newathlete-34", scene: existing(), request: createAthlete("{", null), status: 422, body: BROKEN_JSON },
  rejected("newathlete-35", { ci: "１２３４５" }, badCi("１２３４５")),
  created("newathlete-37", { name: ` ${"🥋".repeat(120)} ` }, { name: "🥋".repeat(120) }),
  rejected("newathlete-38", { name: "x".repeat(121) }, inBody("string_too_long", "name", "Puede tener hasta 120 caracteres", "x".repeat(121), { max_length: 120 })),
  rejected("newathlete-39", { name: "   " }, empty("name", "   ")),
];

const born = (id: number, name: string, changes: Row = {}): Row => ({ ...athlete(id, 1, name), birth_date: "2012-03-14", ...changes });
const warns = (id: string, others: Row[], similar: number[], changes: object = {}): Case => ({
  id, scene: scene({ athletes: others }), request: create(changes), status: 201, body: { similar_athlete_ids: similar },
});

const similar: Case[] = [
  warns("similar-01", [born(1, "ANA  PEREZ")], [1], { name: " aña Pérez " }),
  warns("similar-02", [born(1, "Ana Pérez", { birth_date: "2012-03-15" })], []),
  warns("similar-03", [born(1, "Ana Pérez Rojas")], []),
  warns("similar-04", [born(1, "Ana Pérez", { ci: "1234567" })], [], { ci: "7654321" }),
  warns("similar-05", [born(1, "Ana Pérez", { ci: "1234567" })], [1]),
  warns("similar-06", [born(1, "Ana Pérez")], [1], { ci: "7654321" }),
  warns("similar-07", [born(3, "Ana Pérez"), born(1, "ana perez"), born(2, "Ana Rojas"), born(5, "ANA PÉREZ")], [1, 3, 5]),
  warns("similar-08", [born(1, "Ana Pérez", { club_id: 3, gender: "MALE", grade: "DAN", weight_kg: 90 })], [1]),
  warns("similar-09", [born(1, "Ana Strauß")], [1], { name: "ANA STRAUSS" }),
  warns("similar-11", [born(1, "ANA STRAUẞ")], [1], { name: "Ana Strauß" }),
  warns("similar-10", [born(1, "Ana")], []),
];

const ids = (...values: number[]) => values.map((id) => ({ id }));
const people = scene({
  athletes: [
    athlete(1, 1, "Zoe Ñandú"), { ...athlete(2, 1, "PEREZ Luis"), ci: "7000002" }, athlete(3, 2, "ana Mamani"), { ...athlete(4, 1, "Ana Pérez"), ci: "8123456-1A" }, athlete(5, 3, "Ángel Nandú"), athlete(6, 1, "Eva Strauß"),
  ],
});
const search = (id: string, query: string, ...found: number[]): Case => ({ id, scene: people, request: listAthletes(query), status: 200, body: ids(...found) });
const hidden = (id: string, request: Request, from = secretScene): Case => ({ id, scene: from, request, status: request.who === null ? 401 : 403, body: request.who === null ? MISSING_TOKEN : FORBIDDEN, absent: PRIVATE });
export const weigherScene = { ...secretScene, ...weigherOnly };

const listing: Case[] = [
  { id: "athletes-01", scene: scene({ ...FAMILY, athletes: [{ ...athlete(3, 2, "ana Mamani") }, secret, { ...athlete(2, 3, "Zoe") }] }), request: listAthletes(), status: 200, body: [SECRET_SHOWN, { id: 2, club: { id: 3, name: "aguila" } }, { id: 3, ci: null, height_cm: null, account_id: null, club: { id: 2, name: "Águila" } }] },
  { id: "athletes-02", scene: scene({ athletes: [athlete(3, 1, "José Quispe"), athlete(1, 1, "Zoe"), athlete(2, 2, "José Quispe")] }), request: listAthletes(), status: 200, body: ids(2, 3, 1) },
  search("athletes-03", "?q=perez", 4, 2),
  search("athletes-04", "?q=P%C3%89REZ", 4, 2),
  search("athletes-05", "?q=%C3%B1andu", 1, 5),
  search("athletes-06", "?q=0000", 2),
  search("athletes-07", "?q=-1a", 4),
  search("athletes-08", "?q=", 4, 6, 2, 1, 3, 5),
  search("athletes-09", "?q=%20+", 4, 6, 2, 1, 3, 5),
  search("athletes-10", "?q=+ana+", 4, 3),
  search("athletes-11", "?q=ana++p"),
  search("athletes-12", "?q=nadie"),
  search("athletes-13", "?q=%25"),
  search("athletes-21", "?q=_"),
  { id: "athletes-14", scene: scene(), request: listAthletes(), status: 200, body: [] },
  hidden("athletes-15", listAthletes("", "table")),
  hidden("athletes-16", listAthletes("", null)),
  hidden("athletes-17", listAthletes("", "weigher"), weigherScene),
  { id: "athletes-18", scene: people, request: listAthletes("?q=ana", "chief"), status: 200, body: ids(4, 3) },
  search("athletes-19", "?q=zorros"),
  search("athletes-20", "?q=strauss", 6),
  search("athletes-22", "?q=zoe&q=luis", 2),
  search("athletes-23", "?q=luis+7000002"),
  search("athletes-24", "?q=null"),
];

const seeing: Case[] = [
  { id: "athlete-01", scene: secretScene, request: seeAthlete(), status: 200, body: SECRET_SHOWN },
  { id: "athlete-02", scene: scene({ athletes: [athlete(1, 1), { ...athlete(2, 2, "Ana Pérez"), gender: "FEMALE", grade: "DAN" }] }), request: seeAthlete(2), status: 200, body: { id: 2, name: "Ana Pérez", ci: null, birth_date: "2014-01-01", gender: "female", grade: "dan", weight_kg: 40, height_cm: null, club_id: 2, account_id: null, club: { id: 2, name: "Águila" } } },
  { id: "athlete-03", scene: secretScene, request: seeAthlete(99), status: 404, body: NO_ATHLETE },
  hidden("athlete-04", seeAthlete(1, "table")),
  hidden("athlete-05", seeAthlete(1, null)),
  hidden("athlete-06", seeAthlete(1, "weigher"), weigherScene),
  hidden("athlete-07", seeAthlete(99, "table")),
  { id: "athlete-08", scene: secretScene, request: seeAthlete(1, "chief"), status: 200, body: SECRET_SHOWN },
  { id: "athlete-09", scene: scene({ athletes: [athlete(1, 3)] }), request: seeAthlete(), status: 200, body: { id: 1, club_id: 3, club: { id: 3, name: "aguila" } } },
];

const group = (id: number, position: number, from_grade: string): Row => ({ id, tournament_id: 1, position, name: `Grupo ${id}`, from_grade, poomsae_min_gold: null, poomsae_min_silver: null, poomsae_min_bronze: null });
const offering = (changes: Row = {}, status = "REGISTRATION_OPEN", more: Scene = {}): Scene =>
  scene({
    tournaments: [tournament(1, status, { registration_deadline: "2026-11-14 00:00:00.000000" })],
    categories: [category(1, { area_id: 2 }), category(2, { min_weight: 40.1, max_weight: null, weight_label: "Más de 40 kg", weight_position: 1 }), category(3, { gender: "FEMALE", max_weight: null }), category(4, POOMSAE), category(5, FESTIVAL), category(6, { ...FESTIVAL, gender: "FEMALE" })],
    athletes: [{ ...athlete(1, 1), ...changes }],
    ...more,
  });
const fits = (id: string, from: Scene, ...found: number[]): Case => ({ id, scene: from, request: seeWhereFits(), status: 200, body: ids(...found) });
const byGrade = (grade: string, groups = [group(1, 0, "KUP_10"), group(2, 1, "KUP_5")]) => offering({ grade }, "REGISTRATION_OPEN", { grade_groups: groups, categories: [category(1), category(2, { grade_group_id: 2 })] });

const fitting: Case[] = [
  {
    id: "fits-01", scene: { ...offering(), brackets: [bracket(2)] }, request: seeWhereFits(), status: 200,
    body: [
      { id: 1, tournament_id: 1, discipline: "sparring", gender: "male", age_label: "Cadete", min_age: 10, max_age: null, weight_label: "Hasta 40 kg", min_weight: null, max_weight: 40, rounds_to_win: 2, area_id: 2, grade_group_id: 1, grade_group_name: "Única", name: "Única · Cadete · Masculino · Hasta 40 kg", has_bracket: true, is_festival: false },
      { id: 4, discipline: "poomsae", name: "Poomsae · Única · Cadete · Masculino", has_bracket: false, is_festival: false },
    ],
  },
  fits("fits-02", offering({ weight_kg: 40 }), 1, 4),
  fits("fits-03", offering({ weight_kg: 40.1 }), 2, 4),
  { ...fits("fits-04", offering({ birth_date: "2017-01-01", weight_kg: 60 })), body: [{ id: 5, is_festival: true, grade_group_name: null, name: "Festival · Masculino · Todos los pesos" }] },
  fits("fits-05", offering({ birth_date: "2016-12-31" }), 1, 4),
  fits("fits-06", byGrade("KUP_6"), 1),
  fits("fits-07", byGrade("KUP_5"), 2),
  fits("fits-08", offering({}, "REGISTRATION_OPEN", {
    tournaments: [tournament(1, "REGISTRATION_OPEN"), tournament(2, "REGISTRATION_OPEN")],
    age_divisions: [{ id: 2, tournament_id: 1, position: 1, name: "Cadete", from_age: 10 }, { id: 4, tournament_id: 2, position: 1, name: "Cadete", from_age: 10 }],
    grade_groups: [group(1, 0, "KUP_10"), { ...group(2, 0, "KUP_10"), tournament_id: 2 }],
    categories: [category(1, { tournament_id: 2, grade_group_id: 2, age_division_id: 4 }), category(2)],
  }), 2),
  fits("fits-09", { ...offering(), registrations: [registration(1)] }, 1, 4),
  fits("fits-10", offering({ gender: "FEMALE", weight_kg: 90, birth_date: "2027-01-01" })),
  fits("fits-11", offering({}, "DRAFT"), 1, 4),
  fits("fits-12", offering({}, "FINISHED"), 1, 4),
  { id: "fits-13", scene: offering(), request: seeWhereFits("?tournament_id=99", "admin", 99), status: 404, body: NO_ATHLETE },
  { id: "fits-14", scene: offering(), request: seeWhereFits("?tournament_id=99"), status: 404, body: NO_TOURNAMENT },
  { id: "fits-15", scene: offering(), request: seeWhereFits(""), status: 422, body: problems({ type: "missing", loc: ["query", "tournament_id"], msg: "Falta este campo", input: null }) },
  { id: "fits-16", scene: offering(), request: seeWhereFits("?tournament_id=x", "admin", "abc"), status: 422, body: problems(...[["path", "athlete_id", "abc"], ["query", "tournament_id", "x"]].map(([place, field, input]) => ({ type: "int_parsing", loc: [place, field], msg: "Tiene que ser un número entero", input }))) },
  { id: "fits-17", scene: offering(), request: seeWhereFits("?tournament_id=1", "table"), status: 403, body: FORBIDDEN },
  { id: "fits-18", scene: offering(), request: seeWhereFits("?tournament_id=1", null), status: 401, body: MISSING_TOKEN },
  hidden("fits-20", seeWhereFits("?tournament_id=1", "weigher"), { ...offering(), ...weigherOnly }),
  fits("fits-19", byGrade("KUP_6", [group(1, 1, "KUP_5"), group(2, 0, "KUP_10")]), 2),
];

export const athletes = [...creating, ...similar, ...listing, ...seeing, ...fitting];
