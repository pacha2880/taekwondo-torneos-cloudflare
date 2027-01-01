import { enrolled, FEMALE, FESTIVAL, HEAVY, IN_SECOND, LIGHT, POOMSAE, running } from "./athlete_update.ts";
import { HALF_EMOJI, PRIVATE, SECRET_SHOWN } from "./athletes.ts";
import { badCi, badPathId, below, BROKEN_JSON, ciAndDeclaration, CI_TAKEN_FOR_FAMILIES, empty, missing, MISSING_TOKEN, NO_ATHLETE, NO_CLUB, NO_TOURNAMENT, neitherCiNorDeclaration, notPositiveWeight, notText, ONLY_ACCOUNTS, problems, tooHeavyForAPerson } from "./errors.ts";
import { account } from "./family_access.ts";
import { createMyAthlete, editMyAthlete, listMyAthletes, seeMyAthlete, seeWhereMineFits } from "./requests.ts";
import { athlete, type Case, category, detail, type Request, type Row, type Scene, scene } from "./scene.ts";

const BETO = "family:beto";
export const TWO_FAMILIES: Scene = { accounts: [account(1, "ana"), account(2, "beto")] };
const SECRET: Row = { ...athlete(1, 1, "Mateo Quispe"), ci: "7654321-1A", birth_date: "2013-03-07", weight_kg: 41.3, height_cm: 163, account_id: 1 };
const child = (id: number, account_id: number | null, values: Row = {}): Row => ({ ...athlete(id, 1), account_id, ...values });
const mine = (...others: Row[]): Scene => scene({ ...TWO_FAMILIES, athletes: [SECRET, ...others] });
const ids = (...values: number[]) => values.map((id) => ({ id }));
const refused = (id: string, from: Scene, request: Request, after: Case["after"] = {}): Case => ({
  id, scene: from, request, status: request.who === null ? 401 : 403, body: request.who === null ? MISSING_TOKEN : ONLY_ACCOUNTS, absent: PRIVATE, after,
});

const several = mine(child(2, 2, { name: "Ana" }), child(3, 1, { name: "Zoe" }), child(4, null, { name: "Beto" }), child(5, 1, { name: "ana" }), child(6, 1, { name: "Zoe" }), child(7, 1, { name: "Águila" }));
const listing: Case[] = [
  { id: "myathletes-01", scene: several, request: listMyAthletes(), status: 200, body: ids(1, 3, 6, 5, 7) },
  { id: "myathletes-02", scene: several, request: listMyAthletes(BETO), status: 200, body: ids(2), absent: PRIVATE },
  { id: "myathletes-03", scene: mine(), request: listMyAthletes(), status: 200, body: [SECRET_SHOWN] },
  { id: "myathletes-04", scene: mine(), request: listMyAthletes("family:nueva"), status: 200, body: [], count: { accounts: 3 } },
  refused("myathletes-05", mine(), listMyAthletes("admin")),
  refused("myathletes-06", mine(), listMyAthletes("table")),
  refused("myathletes-07", mine(), listMyAthletes(null)),
];

const seeing: Case[] = [
  { id: "myathlete-01", scene: mine(), request: seeMyAthlete(), status: 200, body: SECRET_SHOWN },
  { id: "myathlete-02", scene: mine(), request: seeMyAthlete(1, BETO), status: 404, body: NO_ATHLETE, absent: PRIVATE },
  { id: "myathlete-03", scene: mine(child(2, null)), request: seeMyAthlete(2), status: 404, body: NO_ATHLETE },
  { id: "myathlete-04", scene: mine(), request: seeMyAthlete(99), status: 404, body: NO_ATHLETE },
  { id: "myathlete-05", scene: mine(), request: seeMyAthlete("abc"), status: 422, body: problems(badPathId("athlete_id", "abc")) },
  refused("myathlete-06", mine(), seeMyAthlete(1, "admin")),
  refused("myathlete-07", mine(), seeMyAthlete(1, null)),
];

const SENT = { name: "Ana Pérez", birth_date: "2012-03-14", gender: "female", grade: "kup_6", weight_kg: 38.5, club_id: 2 };
const NO_LISTS = { similar_athlete_ids: [], moved_registrations: [], withdrawn_category_ids: [] };
const SHOWN = { ...SENT, id: 2, ci: null, height_cm: null, account_id: 1, club: { id: 2, name: "Águila" }, ...NO_LISTS };
const STORED = { ...SENT, gender: "FEMALE", grade: "KUP_6", ci: null, height_cm: null, account_id: 1 };
const create = (changes: object = {}, who: string | null = "family:ana") => createMyAthlete({ ...SENT, ...("ci" in changes ? {} : { has_no_ci: true }), ...changes }, who);
const created = (id: string, changes: object = {}, shown: Row = {}): Case => ({ id, scene: mine(), request: create(changes), status: 201, body: { ...SHOWN, ...shown }, after: { athletes: { 2: { ...STORED, ...shown } } } });
const notCreated = (id: string, from: Scene, request: Request, status: number, body: object): Case => ({ id, scene: from, request, status, body, count: { athletes: from.athletes!.length } });
const childrenOf = (account_id: number, count: number) => scene({ ...TWO_FAMILIES, athletes: Array.from({ length: count }, (_, index) => child(index + 1, account_id, index ? {} : { ci: "1234567" })) });
const FULL = detail("Una cuenta puede tener hasta 200 atletas");
const REQUIRED = ["name", "birth_date", "gender", "grade", "weight_kg", "club_id"];

const creating: Case[] = [
  created("mynewathlete-01", { ci: " 1234567-1a ", height_cm: 152 }, { ci: "1234567-1A", height_cm: 152 }),
  created("mynewathlete-02"),
  created("mynewathlete-03", { account_id: 2, id: 9 }),
  notCreated("mynewathlete-04", mine(child(2, 2, { ci: "1234567" })), create({ ci: "1234567" }), 409, CI_TAKEN_FOR_FAMILIES),
  notCreated("mynewathlete-05", mine(child(2, null, { ci: "1234567" })), create({ ci: "1234567" }), 409, CI_TAKEN_FOR_FAMILIES),
  notCreated("mynewathlete-06", mine(), create({ ci: "7654321-1a" }), 409, CI_TAKEN_FOR_FAMILIES),
  notCreated("mynewathlete-07", mine(), create({ club_id: 99, ci: "7654321-1A" }), 404, NO_CLUB),
  { id: "mynewathlete-08", scene: childrenOf(1, 199), request: create(), status: 201, body: { id: 200, account_id: 1 } },
  notCreated("mynewathlete-09", childrenOf(1, 200), create(), 422, FULL),
  { id: "mynewathlete-10", scene: childrenOf(2, 200), request: create(), status: 201, body: { id: 201, account_id: 1 } },
  notCreated("mynewathlete-11", childrenOf(1, 200), create({ club_id: 99 }), 404, NO_CLUB),
  notCreated("mynewathlete-12", childrenOf(1, 200), create({ ci: "1234567" }), 422, FULL),
  { id: "mynewathlete-13", scene: mine(child(2, 2, { name: "ana  PEREZ", birth_date: "2012-03-14" })), request: create(), status: 201, body: { id: 3, similar_athlete_ids: [2] }, absent: ["ana  PEREZ"] },
  notCreated("mynewathlete-14", mine(), createMyAthlete({}), 422, problems(missing("name", {}), neitherCiNorDeclaration(), ...REQUIRED.slice(1).map((field) => missing(field, {})))),
  notCreated("mynewathlete-26", mine(), createMyAthlete(SENT), 422, problems(neitherCiNorDeclaration())),
  notCreated("mynewathlete-27", mine(), create({ ci: "1234567", has_no_ci: true }), 422, problems(ciAndDeclaration("1234567"))),
  notCreated("mynewathlete-15", mine(), create({ ci: "1234", club_id: 0 }), 422, problems(badCi("1234"), below("club_id", 1, 0))),
  notCreated("mynewathlete-16", mine(), create({ name: HALF_EMOJI }), 422, problems(notText("name", HALF_EMOJI))),
  notCreated("mynewathlete-23", mine(), create({ weight_kg: 0 }), 422, problems(notPositiveWeight(0))),
  created("mynewathlete-24", { weight_kg: 300 }, { weight_kg: 300 }),
  notCreated("mynewathlete-25", mine(), create({ weight_kg: 300.1 }), 422, problems(tooHeavyForAPerson(300.1))),
  { id: "mynewathlete-17", scene: scene(), request: create({}, "family:nueva"), status: 201, body: { id: 1, account_id: 1 }, count: { accounts: 1, athletes: 1 } },
  { id: "mynewathlete-18", scene: mine(), before: [create()], request: listMyAthletes(), status: 200, body: ids(2, 1) },
  ...["admin", "table", null].map((who, index) => ({ ...refused(`mynewathlete-${19 + index}`, mine(), create({}, who)), count: { athletes: 1 } })),
  { id: "mynewathlete-22", scene: mine(), request: createMyAthlete("{", null), status: 422, body: BROKEN_JSON },
];

const UNCHANGED = { athletes: { 1: SECRET } };
const edited = (id: string, body: object, stored: Row, shown: object = stored): Case => ({ id, scene: mine(), request: editMyAthlete(body), status: 200, body: { ...SECRET_SHOWN, ...NO_LISTS, ...shown }, after: { athletes: { 1: { ...SECRET, ...stored } } } });
const notEdited = (id: string, from: Scene, request: Request, status: number, body: object): Case => ({ id, scene: from, request, status, body, after: UNCHANGED });

const editing: Case[] = [
  edited("myeditathlete-01", { name: " Ana Pérez ", ci: "1234567", weight_kg: 38.5, club_id: 2 }, { name: "Ana Pérez", ci: "1234567", weight_kg: 38.5, club_id: 2 }, { name: "Ana Pérez", ci: "1234567", weight_kg: 38.5, club_id: 2, club: { id: 2, name: "Águila" } }),
  edited("myeditathlete-02", {}, {}),
  notEdited("myeditathlete-03", mine(), editMyAthlete({ name: null, ci: null, height_cm: null, club_id: null }), 422, problems(neitherCiNorDeclaration())),
  edited("myeditathlete-23", { ci: null, has_no_ci: true, height_cm: null }, { ci: null, height_cm: null }),
  notEdited("myeditathlete-24", mine(), editMyAthlete({ ci: "1234567", has_no_ci: true }), 422, problems(ciAndDeclaration("1234567"))),
  { id: "myeditathlete-25", scene: mine(child(2, 1)), request: editMyAthlete({ name: "Otro" }, { id: 2 }), status: 200, body: { name: "Otro", ci: null }, after: { athletes: { 2: { name: "Otro", ci: null } } } },
  edited("myeditathlete-04", { account_id: 2, id: 9 }, {}),
  edited("myeditathlete-05", { ci: "7654321-1a" }, {}),
  { ...notEdited("myeditathlete-06", mine(), editMyAthlete({ name: "Otro" }, { who: BETO }), 404, NO_ATHLETE), absent: PRIVATE },
  { ...notEdited("myeditathlete-07", mine(child(2, null)), editMyAthlete({ name: "Otro" }, { id: 2 }), 404, NO_ATHLETE), after: { athletes: { 2: { name: "Atleta 2" } } } },
  notEdited("myeditathlete-08", mine(), editMyAthlete({ club_id: 99 }, { id: 99 }), 404, NO_ATHLETE),
  notEdited("myeditathlete-09", mine(), editMyAthlete({ name: "Otro", club_id: 99 }), 404, NO_CLUB),
  notEdited("myeditathlete-10", mine(child(2, 2, { ci: "1234567" })), editMyAthlete({ name: "Otro", ci: "1234567" }), 409, CI_TAKEN_FOR_FAMILIES),
  notEdited("myeditathlete-11", mine(child(2, 2, { ci: "1234567" })), editMyAthlete({ ci: "1234567", club_id: 99 }), 404, NO_CLUB),
  { id: "myeditathlete-12", scene: mine(child(2, 2, { name: "Ana Pérez", birth_date: "2013-03-07" })), request: editMyAthlete({ name: "ana perez" }), status: 200, body: { name: "ana perez", similar_athlete_ids: [2] } },
  notEdited("myeditathlete-13", mine(), editMyAthlete({ name: "" }, { id: "abc", query: "?confirm_withdrawal=si" }), 422, problems(badPathId("athlete_id", "abc"), { type: "bool_parsing", loc: ["query", "confirm_withdrawal"], msg: "Tiene que ser true o false", input: "si" }, empty("name", ""))),
  notEdited("myeditathlete-14", mine(), editMyAthlete({ ci: HALF_EMOJI }), 422, problems(notText("ci", HALF_EMOJI))),
  notEdited("myeditathlete-20", mine(), editMyAthlete({ name: "Otro", weight_kg: 0 }), 422, problems(notPositiveWeight(0))),
  edited("myeditathlete-21", { weight_kg: 300 }, { weight_kg: 300 }),
  notEdited("myeditathlete-22", mine(), editMyAthlete({ name: "Otro", weight_kg: 300.1 }), 422, problems(tooHeavyForAPerson(300.1))),
  ...["admin", "table", null].map((who, index) => refused(`myeditathlete-${15 + index}`, mine(), editMyAthlete({ name: "Otro" }, { who }), UNCHANGED)),
  notEdited("myeditathlete-19", mine(), editMyAthlete({ name: "" }, { who: BETO }), 422, problems(empty("name", ""))),
  { id: "myeditathlete-18", scene: mine(), request: editMyAthlete("{", { who: null }), status: 422, body: BROKEN_JSON },
];

const ofAna = (statuses: string[], registrations: Row[], changes: Row = {}) => running(statuses, registrations, { account_id: 1, ...changes }, TWO_FAMILIES);
const inLight = (status: string, values: Row = {}) => ofAna([status], [enrolled(1, LIGHT, values)]);
const weighed = { weigh_in_status: "CLEARED", first_weight_kg: 40.6, second_weight_kg: 40 };
const CONFIRMED = { query: "?confirm_withdrawal=true" };
const HEAVIER = { weight_kg: 40.1 };
const needsConfirmation = detail(
  "Este cambio retira al atleta de: Única · Cadete · Masculino · Hasta 40 kg (Copa 1). Hay que confirmar para continuar: pasa a la categoría de la misma modalidad del torneo donde encaje o, si no encaja en ninguna, se lo retira",
);
const locked = (id: number) => detail(`No se puede hacer este cambio: el atleta dejaría de encajar en su categoría del torneo «Copa ${id}»`);
const moved = (registration_id: number, category_id: number) => ({ moved_registrations: [{ registration_id, category_id }], withdrawn_category_ids: [] });
const stays = (values: Row = {}) => ({ athletes: { 1: { weight_kg: 40 } }, registrations: { 1: { category_id: LIGHT, ...values } } });
const lockedIn = (id: string, status: string): Case => ({ id, scene: inLight(status, weighed), request: editMyAthlete(HEAVIER, CONFIRMED), status: 409, body: locked(1), after: stays(weighed) });
const accepted = (id: string, status: string): Case => ({ id, scene: inLight(status, weighed), request: editMyAthlete(HEAVIER), status: 200, body: { ...HEAVIER, moved_registrations: [], withdrawn_category_ids: [] }, after: { registrations: { 1: { category_id: LIGHT, ...weighed } } } });

const refitting: Case[] = [
  { id: "myrefit-01", scene: inLight("REGISTRATION_OPEN"), request: editMyAthlete(HEAVIER), status: 409, body: needsConfirmation, after: stays() },
  { id: "myrefit-02", scene: inLight("REGISTRATION_OPEN", { registered_by_account_id: 1 }), request: editMyAthlete(HEAVIER, CONFIRMED), status: 200, body: { ...HEAVIER, ...moved(1, HEAVY) }, after: { registrations: { 1: { category_id: HEAVY, weigh_in_status: "PENDING", registered_by_account_id: 1 } } } },
  lockedIn("myrefit-03", "WEIGH_IN"),
  { ...lockedIn("myrefit-04", "WEIGH_IN"), request: editMyAthlete(HEAVIER) },
  lockedIn("myrefit-05", "OVERDUE"),
  lockedIn("myrefit-06", "IN_PROGRESS"),
  accepted("myrefit-07", "FINISHED"),
  accepted("myrefit-08", "DRAFT"),
  { id: "myrefit-09", scene: inLight("WEIGH_IN", weighed), request: editMyAthlete({ weight_kg: 38 }), status: 200, body: { weight_kg: 38, moved_registrations: [] }, after: { registrations: { 1: { category_id: LIGHT, ...weighed } } } },
  { id: "myrefit-10", scene: ofAna(["REGISTRATION_OPEN", "WEIGH_IN"], [enrolled(1, LIGHT), enrolled(2, IN_SECOND + LIGHT)]), request: editMyAthlete(HEAVIER, CONFIRMED), status: 409, body: locked(2), after: { ...stays(), registrations: { 1: { category_id: LIGHT }, 2: { category_id: IN_SECOND + LIGHT } } } },
  { id: "myrefit-11", scene: ofAna(["REGISTRATION_OPEN"], [enrolled(1, LIGHT)]), request: editMyAthlete({ birth_date: "2027-01-01" }, CONFIRMED), status: 200, body: { moved_registrations: [], withdrawn_category_ids: [LIGHT] }, count: { registrations: 0 } },
  { id: "myrefit-12", scene: ofAna(["WEIGH_IN"], [enrolled(1, LIGHT, weighed)], { weight_kg: 60 }), request: editMyAthlete({ name: "Otro" }), status: 200, body: { name: "Otro", moved_registrations: [] } },
  { id: "myrefit-13", scene: ofAna(["WEIGH_IN", "IN_PROGRESS"], [enrolled(1, IN_SECOND + LIGHT), enrolled(2, LIGHT)]), request: editMyAthlete({ gender: "female" }), status: 409, body: locked(1) },
];

const offering = (status = "REGISTRATION_OPEN", more: Scene = {}) => ({ ...ofAna([status], []), ...more });
const fits = (id: string, from: Scene, ...categories: number[]): Case => ({ id, scene: from, request: seeWhereMineFits(), status: 200, body: ids(...categories) });
const fitting: Case[] = [
  {
    ...fits("myfits-01", offering()),
    body: [{ id: LIGHT, tournament_id: 1, name: "Única · Cadete · Masculino · Hasta 40 kg", has_bracket: false, is_festival: false }, { id: POOMSAE, discipline: "poomsae" }],
  },
  fits("myfits-02", ofAna(["REGISTRATION_OPEN"], [enrolled(1, LIGHT)]), LIGHT, POOMSAE),
  fits("myfits-03", offering("FINISHED"), LIGHT, POOMSAE),
  fits("myfits-04", offering("IN_PROGRESS", { categories: [category(1, { gender: "FEMALE" })] })),
  { id: "myfits-05", scene: offering("DRAFT"), request: seeWhereMineFits(), status: 404, body: NO_TOURNAMENT },
  { id: "myfits-06", scene: offering(), request: seeWhereMineFits("?tournament_id=99"), status: 404, body: NO_TOURNAMENT },
  { id: "myfits-07", scene: offering(), request: seeWhereMineFits("?tournament_id=99", BETO), status: 404, body: NO_ATHLETE },
  { id: "myfits-08", scene: offering(), request: seeWhereMineFits("?tournament_id=1", "family:ana", 2), status: 404, body: NO_ATHLETE },
  { id: "myfits-09", scene: offering(), request: seeWhereMineFits("", "family:ana", "abc"), status: 422, body: problems(badPathId("athlete_id", "abc"), { type: "missing", loc: ["query", "tournament_id"], msg: "Falta este campo", input: null }) },
  refused("myfits-10", offering(), seeWhereMineFits("?tournament_id=1", "admin")),
  refused("myfits-11", offering(), seeWhereMineFits("?tournament_id=1", null)),
  fits("myfits-12", ofAna(["REGISTRATION_OPEN"], [], { gender: "FEMALE", birth_date: "2016-12-31" }), FEMALE, FEMALE + 2),
  fits("myfits-13", ofAna(["REGISTRATION_OPEN"], [], { birth_date: "2017-01-01" }), FESTIVAL),
];

export const myAthletes = [...listing, ...seeing, ...creating, ...editing, ...refitting, ...fitting];
