import { CHALLENGE, FORBIDDEN, MISSING_TOKEN, NO_CATEGORY, REGISTRANTS_ARE_SECRET } from "./errors.ts";
import { listCategories, seeCategory, seeEligible, seeRegistrants } from "./requests.ts";
import { athlete, bracket, type Case, category, NOW_STORED, registration, type Row, type Scene, scene, tournament } from "./scene.ts";

const NEXT_WEEK = "2026-11-22 14:00:00.000000";
const open = (more: Scene = {}, deadline = NEXT_WEEK): Scene => scene({ tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline: deadline })], ...more });
export const FESTIVAL = { grade_group_id: null, age_division_id: 1, age_label: "Festival", min_age: 0, max_age: 9, weight_label: "Todos los pesos", max_weight: null };
export const POOMSAE = { discipline: "POOMSAE", weight_label: "Todos los pesos", max_weight: null, weight_position: null };
const threeKinds = scene({
  brackets: [bracket(2)],
  categories: [category(1, { area_id: 2, min_weight: 36.1, max_age: 14, rounds_to_win: 1 }), category(2, { ...FESTIVAL, gender: "FEMALE" }), category(3, POOMSAE)],
});
const SPARRING_SHOWN = {
  id: 1, tournament_id: 1, discipline: "sparring", gender: "male", age_label: "Cadete", min_age: 10, max_age: 14, weight_label: "Hasta 40 kg", min_weight: 36.1, max_weight: 40, rounds_to_win: 1, area_id: 2,
  grade_group_id: 1, grade_group_name: "Única", name: "Única · Cadete · Masculino · Hasta 40 kg", has_bracket: true, is_festival: false,
};
const FESTIVAL_SHOWN = {
  id: 2, tournament_id: 1, discipline: "sparring", gender: "female", age_label: "Festival", min_age: 0, max_age: 9, weight_label: "Todos los pesos", min_weight: null, max_weight: null, rounds_to_win: 2, area_id: null,
  grade_group_id: null, grade_group_name: null, name: "Festival · Femenino · Todos los pesos", has_bracket: false, is_festival: true,
};
const POOMSAE_SHOWN = {
  id: 3, tournament_id: 1, discipline: "poomsae", gender: "male", age_label: "Cadete", min_age: 10, max_age: null, weight_label: "Todos los pesos", min_weight: null, max_weight: null, rounds_to_win: 2, area_id: null,
  grade_group_id: 1, grade_group_name: "Única", name: "Poomsae · Única · Cadete · Masculino", has_bracket: false, is_festival: false,
};

const several = scene({
  tournaments: [tournament(1, "IN_PROGRESS"), tournament(2, "DRAFT"), tournament(3, "FINISHED"), tournament(4, "REGISTRATION_OPEN")],
  age_divisions: [1, 2, 3, 4].map((id) => ({ id, tournament_id: id, position: 1, name: "Cadete", from_age: 10 })),
  grade_groups: [1, 2, 3, 4].map((id) => ({ id, tournament_id: id, position: 0, name: `Grupo ${id}`, from_grade: "KUP_10", poomsae_min_gold: null, poomsae_min_silver: null, poomsae_min_bronze: null })),
  categories: [
    category(1, { tournament_id: 3, grade_group_id: 3, age_division_id: 3 }),
    category(2, { age_division_id: 1 }),
    category(3, { tournament_id: 2, grade_group_id: 2, age_division_id: 2 }),
    category(4, { ...POOMSAE, age_division_id: 1, gender: "FEMALE" }),
    category(5, { ...POOMSAE, age_division_id: 1 }),
    category(6, { age_division_id: 1, gender: "FEMALE" }),
    category(7, { tournament_id: 4, grade_group_id: 4, age_division_id: 4 }),
  ],
  athletes: [1, 2, 3, 4].map((id) => athlete(id, 1)),
  registrations: [registration(1, { category_id: 2, weigh_in_status: "DISQUALIFIED" }), registration(2, { category_id: 4, weigh_in_status: "NOT_REQUIRED" }), registration(3, { category_id: 3 }), registration(4, { category_id: 7 })],
});
const ids = (...values: number[]) => values.map((id) => ({ id }));
const openWithTwo = (deadline?: string) => open({ categories: [category(1), category(2)], athletes: [athlete(1, 1)], registrations: [registration(1, { category_id: 2, weigh_in_status: "PENDING" })] }, deadline);

const listing: Case[] = [
  { id: "categories-01", scene: several, request: listCategories(), status: 200, body: ids(1, 2, 4, 5, 6, 7) },
  { id: "categories-02", scene: several, request: listCategories("", "chief"), status: 200, body: ids(1, 2, 3, 4, 5, 6, 7) },
  { id: "categories-03", scene: several, request: listCategories("?tournament_id=1"), status: 200, body: ids(2, 4, 5, 6) },
  { id: "categories-04", scene: several, request: listCategories("?tournament_id=99", "admin"), status: 200, body: [] },
  { id: "categories-05", scene: several, request: listCategories("?tournament_id=2", "table"), status: 200, body: [] },
  { id: "categories-06", scene: several, request: listCategories("?grade_group_id=3"), status: 200, body: ids(1) },
  { id: "categories-07", scene: several, request: listCategories("?gender=female&discipline=poomsae"), status: 200, body: ids(4) },
  { id: "categories-08", scene: several, request: listCategories("?has_registrants=true&tournament_id=4"), status: 200, body: ids(7) },
  { id: "categories-09", scene: several, request: listCategories("?has_registrants=false&tournament_id=1"), status: 200, body: ids(5, 6) },
  { id: "categories-10", scene: openWithTwo(), request: listCategories("?has_registrants=true&tournament_id=1"), status: 403, body: REGISTRANTS_ARE_SECRET },
  { id: "categories-11", scene: openWithTwo(), request: listCategories("?has_registrants=false&tournament_id=1"), status: 403, body: REGISTRANTS_ARE_SECRET },
  { id: "categories-12", scene: openWithTwo(), request: listCategories("?has_registrants=true&tournament_id=1", "table"), status: 403, body: REGISTRANTS_ARE_SECRET },
  { id: "categories-13", scene: openWithTwo(), request: listCategories("?has_registrants=true&tournament_id=1", "admin"), status: 200, body: ids(2) },
  { id: "categories-14", scene: several, request: listCategories("?has_registrants=true"), status: 403, body: REGISTRANTS_ARE_SECRET },
  { id: "categories-15", scene: several, request: listCategories("?has_registrants=true", "chief"), status: 200, body: ids(2, 3, 4, 7) },
  { id: "categories-16", scene: several, request: listCategories("?has_registrants=true&tournament_id=99"), status: 403, body: REGISTRANTS_ARE_SECRET },
  { id: "categories-17", scene: several, request: listCategories("?has_registrants=true&tournament_id=2"), status: 403, body: REGISTRANTS_ARE_SECRET },
  { id: "categories-18", scene: openWithTwo(NOW_STORED), request: listCategories("?has_registrants=true&tournament_id=1"), status: 200, body: ids(2) },
  { id: "categories-19", scene: threeKinds, request: listCategories("?tournament_id=1"), status: 200, body: [SPARRING_SHOWN, FESTIVAL_SHOWN, POOMSAE_SHOWN] },
];

const draft = scene({ tournaments: [tournament(1, "DRAFT")], athletes: [athlete(1, 1)] });

const seeing: Case[] = [
  { id: "category-01", scene: threeKinds, request: seeCategory(1), status: 200, body: SPARRING_SHOWN },
  { id: "category-02", scene: threeKinds, request: seeCategory(2), status: 200, body: FESTIVAL_SHOWN },
  { id: "category-03", scene: threeKinds, request: seeCategory(3), status: 200, body: POOMSAE_SHOWN },
  { id: "category-04", scene: threeKinds, request: seeCategory(99), status: 404, body: NO_CATEGORY },
  { id: "category-05", scene: draft, request: seeCategory(), status: 404, body: NO_CATEGORY },
  { id: "category-06", scene: draft, request: seeCategory(1, "table"), status: 404, body: NO_CATEGORY },
  { id: "category-07", scene: draft, request: seeCategory(1, "chief"), status: 200, body: { id: 1, has_bracket: false } },
];

const STATUSES = ["PENDING", "FAILED_FIRST", "SECOND_ALLOWED", "CLEARED", "DISQUALIFIED", "NO_SHOW", "NOT_REQUIRED"];
const PUBLIC_STATUSES = ["pending", "pending", "pending", "cleared", "disqualified", "no_show", "not_required"];
const everyStatus = scene({ athletes: STATUSES.map((_, index) => athlete(index + 1, 1)), registrations: STATUSES.map((weigh_in_status, index) => registration(index + 1, { weigh_in_status, first_weight_kg: 42.5 })) });
const publicStatuses = PUBLIC_STATUSES.map((weigh_in_status, index) => ({ athlete_id: index + 1, weigh_in_status }));
const unordered: Scene = {
  athletes: [athlete(1, 1, "Zoe Quispe"), athlete(2, 2, "ana Mamani"), athlete(3, 3, "Ángel Choque"), athlete(4, 2, "Beatriz Rojas"), athlete(5, 1, "De otra categoría")],
  categories: [category(1), category(2)],
  registrations: [registration(1), registration(2), registration(3), registration(4), registration(5, { category_id: 2 })],
};
const PRIVATE = ["7654321", "2013-03-07", "41.3", "163", "42.1", "40.8", "ci", "birth_date", "weight_kg", "height_cm"];
const secretAthlete = (id: number) => ({ ...athlete(id, 1), ci: `7654321-${id}A`, birth_date: "2013-03-07", weight_kg: 41.3, height_cm: 163 });
const secrets: Scene = { athletes: [secretAthlete(1), secretAthlete(2)], registrations: [1, 2].map((id) => registration(id, { first_weight_kg: 42.1, second_weight_kg: 40.8 })) };

const enrolling: Case[] = [
  {
    id: "registrants-01", scene: scene(unordered), request: seeRegistrants(), status: 200,
    body: [
      { athlete_id: 4, name: "Beatriz Rojas", club: "Águila", weigh_in_status: "cleared" }, { athlete_id: 1, name: "Zoe Quispe", club: "Zorros", weigh_in_status: "cleared" },
      { athlete_id: 2, name: "ana Mamani", club: "Águila", weigh_in_status: "cleared" }, { athlete_id: 3, name: "Ángel Choque", club: "aguila", weigh_in_status: "cleared" },
    ],
  },
  { id: "registrants-02", scene: scene({ athletes: [athlete(1, 1, "Zoe"), athlete(2, 1, "José Quispe"), athlete(3, 2, "José Quispe")], registrations: [registration(1, { athlete_id: 3 }), registration(2), registration(3, { athlete_id: 1 })] }), request: seeRegistrants(), status: 200, body: [{ athlete_id: 2 }, { athlete_id: 3 }, { athlete_id: 1 }] },
  { id: "registrants-03", scene: everyStatus, request: seeRegistrants(), status: 200, body: publicStatuses, absent: ["42.5"] },
  { id: "registrants-04", scene: everyStatus, request: seeRegistrants(1, "chief"), status: 200, body: publicStatuses, absent: ["42.5"] },
  { id: "registrants-05", scene: scene(), request: seeRegistrants(), status: 200, body: [] },
  { id: "registrants-06", scene: open(unordered), request: seeRegistrants(), status: 403, body: REGISTRANTS_ARE_SECRET },
  { id: "registrants-07", scene: open(unordered), request: seeRegistrants(1, "table"), status: 403, body: REGISTRANTS_ARE_SECRET },
  { id: "registrants-08", scene: open(unordered), request: seeRegistrants(1, "admin"), status: 200, body: [{ athlete_id: 4 }, { athlete_id: 1 }, { athlete_id: 2 }, { athlete_id: 3 }] },
  { id: "registrants-09", scene: open(unordered, NOW_STORED), request: seeRegistrants(2), status: 200, body: [{ athlete_id: 5 }] },
  { id: "registrants-10", scene: draft, request: seeRegistrants(), status: 404, body: NO_CATEGORY },
  { id: "registrants-11", scene: scene(unordered), request: seeRegistrants(99), status: 404, body: NO_CATEGORY },
  { id: "registrants-12", scene: scene(secrets), request: seeRegistrants(), status: 200, body: [{ athlete_id: 1, name: "Atleta 1" }, { athlete_id: 2 }], absent: PRIVATE },
];

export const weigherOnly: Scene = {
  team_users: [{ id: 1, username: "weigher", password_hash: "no-se-usa", is_active: 1 }],
  team_user_roles: [{ user_id: 1, role: "WEIGH_IN" }, { user_id: 1, role: "AWARDS" }],
};
const boundary = (values: Row, athletes: Row[], more: Scene = {}): Scene =>
  scene({ categories: [category(1, { min_age: 12, max_age: 14, min_weight: 36.1, max_weight: 40, ...values })], athletes: athletes.map((changes, index) => ({ ...athlete(index + 1, 1), ...changes })), ...more });
const threeGroups: Scene = {
  grade_groups: ["KUP_10", "KUP_5", "KUP_1"].map((from_grade, position) => ({ id: position + 1, tournament_id: 1, position, name: `Grupo ${position}`, from_grade, poomsae_min_gold: null, poomsae_min_silver: null, poomsae_min_bronze: null })),
};
const ages = (...births: string[]) => births.map((birth_date) => ({ birth_date }));
const weights = (...kilos: number[]) => kilos.map((weight_kg) => ({ weight_kg }));
const grades = (...values: string[]) => values.map((grade) => ({ grade }));
const eligible = (id: string, from: Scene, body: unknown): Case => ({ id, scene: from, request: seeEligible(), status: 200, body });

const fitting: Case[] = [
  eligible("eligible-01", boundary({}, [{ name: "Zoe", ci: "1234567-1A", height_cm: 150, grade: "KUP_3", weight_kg: 38.5, account_id: null }, { name: "ana", club_id: 2 }, { name: "Beatriz", club_id: 3 }]), [
    { id: 3, name: "Beatriz", club_id: 3, club: { id: 3, name: "aguila" } },
    { id: 1, name: "Zoe", ci: "1234567-1A", birth_date: "2014-01-01", gender: "male", grade: "kup_3", weight_kg: 38.5, height_cm: 150, club_id: 1, account_id: null, club: { id: 1, name: "Zorros" } },
    { id: 2, name: "ana", ci: null, height_cm: null, club: { id: 2, name: "Águila" } },
  ]),
  eligible("eligible-02", boundary({}, [{ gender: "FEMALE" }, {}]), ids(2)),
  eligible("eligible-03", boundary({}, weights(36.1, 40)), ids(1, 2)),
  eligible("eligible-04", boundary({}, weights(36, 40.1, 38)), ids(3)),
  eligible("eligible-05", boundary({ min_weight: null }, weights(12, 40, 40.1)), ids(1, 2)),
  eligible("eligible-06", boundary({ min_weight: 40.1, max_weight: null }, weights(40, 40.1, 130)), ids(2, 3)),
  eligible("eligible-07", boundary({}, ages("2014-12-31", "2012-01-01")), ids(1, 2)),
  eligible("eligible-08", boundary({}, ages("2015-01-01", "2011-12-31", "2013-06-01")), ids(3)),
  eligible("eligible-09", boundary({ min_age: 30, max_age: null }, ages("1946-01-01", "1996-12-31", "1997-01-01")), ids(1, 2)),
  eligible("eligible-10", boundary({ grade_group_id: 2 }, grades("KUP_5", "KUP_2"), threeGroups), ids(1, 2)),
  eligible("eligible-11", boundary({ grade_group_id: 2 }, grades("KUP_6", "KUP_1", "KUP_3"), threeGroups), ids(3)),
  eligible("eligible-12", boundary({ grade_group_id: 3 }, grades("DAN", "KUP_1", "KUP_2"), threeGroups), ids(1, 2)),
  eligible("eligible-13", boundary({ ...FESTIVAL, min_weight: null }, [{ birth_date: "2019-01-01", grade: "KUP_10", weight_kg: 15 }, { birth_date: "2018-01-01", grade: "KUP_1", weight_kg: 60 }, { birth_date: "2016-12-31" }], threeGroups), ids(1, 2)),
  eligible("eligible-14", boundary({ ...POOMSAE, min_weight: null }, weights(20, 95)), ids(1, 2)),
  eligible("eligible-15", boundary({}, [{}, {}, {}], { categories: [category(1, { min_age: 12 }), category(2)], registrations: [registration(1), registration(2, { category_id: 2 })] }), ids(1, 2, 3)),
  eligible("eligible-16", boundary({}, weights(90)), []),
  { id: "eligible-17", scene: boundary({}, [{}]), request: seeEligible(99), status: 404, body: NO_CATEGORY },
  { id: "eligible-18", scene: scene(secrets), request: seeEligible(1, "table"), status: 403, body: FORBIDDEN, absent: PRIVATE.slice(0, 6) },
  { id: "eligible-19", scene: scene(secrets), request: seeEligible(1, null), status: 401, body: MISSING_TOKEN, headers: CHALLENGE, absent: PRIVATE.slice(0, 6) },
  eligible("eligible-20", boundary({}, [{ name: "Zoe" }, { name: "José Quispe" }, { name: "José Quispe" }]), ids(2, 3, 1)),
  { id: "eligible-22", scene: scene({ ...secrets, ...weigherOnly }), request: seeEligible(1, "weigher"), status: 403, body: FORBIDDEN, absent: PRIVATE.slice(0, 6) },
  { id: "eligible-21", scene: draft, request: seeEligible(1, "chief"), status: 200, body: ids(1) },
];

export const categories = [...listing, ...seeing, ...enrolling, ...fitting];
