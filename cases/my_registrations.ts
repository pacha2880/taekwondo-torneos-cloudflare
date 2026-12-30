import { enrolled, FEMALE, FEMALE_POOMSAE, FESTIVAL, HEAVY, IN_SECOND, LIGHT, POOMSAE, running } from "./athlete_update.ts";
import { PRIVATE, SECRET_SHOWN } from "./athletes.ts";
import { badPathId, below, BROKEN_JSON, inBody, missing, MISSING_TOKEN, NO_ATHLETE, NO_CATEGORY, NO_REGISTRATION, NOT_OPEN, ONLY_ACCOUNTS, problems } from "./errors.ts";
import { TWO_FAMILIES } from "./my_athletes.ts";
import { NO_WEIGHTS, SECRET_ATHLETE } from "./registrations.ts";
import { enrollMine, listMyRegistrations, withdrawMine } from "./requests.ts";
import { athlete, bracket, type Case, detail, type Request, type Row, type Scene, tournament } from "./scene.ts";

const BETO = "family:beto";
const at = (status: string | string[], registrations: Row[] = [], changes: Row = {}, more: Scene = {}) => running([status].flat(), registrations, { account_id: 1, ...changes }, { ...TWO_FAMILIES, ...more });
const open = (registrations: Row[] = [], changes: Row = {}, more: Scene = {}) => at("REGISTRATION_OPEN", registrations, changes, more);
const ids = (...values: number[]) => values.map((id) => ({ id }));
const refused = (id: string, from: Scene, request: Request, after: Case["after"] = {}): Case => ({
  id, scene: from, request, status: request.who === null ? 401 : 403, body: request.who === null ? MISSING_TOKEN : ONLY_ACCOUNTS, absent: PRIVATE, after,
});

const several = at(
  ["REGISTRATION_OPEN", "DRAFT", "FINISHED"],
  [
    enrolled(5, POOMSAE, { weigh_in_status: "NOT_REQUIRED" }), enrolled(2, HEAVY, { weigh_in_status: "FAILED_FIRST", first_weight_kg: 39.9, registered_by_account_id: 1 }), enrolled(4, LIGHT, { athlete_id: 2 }),
    enrolled(3, IN_SECOND + LIGHT), enrolled(1, 2 * IN_SECOND + POOMSAE, { weigh_in_status: "NOT_REQUIRED", poomsae_absence: "NO_SHOW" }), enrolled(6, LIGHT, { athlete_id: 3 }),
  ],
  SECRET_ATHLETE,
  { athletes: [{ ...athlete(1, 1), ...SECRET_ATHLETE }, { ...athlete(2, 2), account_id: 2 }, { ...athlete(3, 2), account_id: 1 }], brackets: [bracket(2, { category_id: HEAVY })] },
);
const listing: Case[] = [
  {
    id: "myregistrations-01", scene: several, request: listMyRegistrations(), status: 200, absent: ["award_delivered", "Atleta 2"],
    body: [
      { id: 1, poomsae_absence: "no_show", category: { tournament_id: 3 } },
      { id: 2, athlete_id: 1, category_id: HEAVY, athlete: SECRET_SHOWN, category: { id: HEAVY, has_bracket: true, name: "Única · Cadete · Masculino · Más de 40 kg" }, weigh_in_status: "failed_first", first_weight_kg: 39.9, second_weight_kg: null, poomsae_absence: null, registered_by_account_id: 1 },
      { id: 3, category: { tournament_id: 2 } }, { id: 5, registered_by_account_id: null, category: { has_bracket: false } }, { id: 6, athlete: { id: 3 } },
    ],
  },
  { id: "myregistrations-02", scene: several, request: listMyRegistrations("?tournament_id=1"), status: 200, body: ids(2, 5, 6) },
  { id: "myregistrations-03", scene: several, request: listMyRegistrations("?tournament_id=99"), status: 200, body: [] },
  { id: "myregistrations-04", scene: several, request: listMyRegistrations("", BETO), status: 200, body: ids(4), absent: PRIVATE },
  { id: "myregistrations-05", scene: several, request: listMyRegistrations("?tournament_id=3", BETO), status: 200, body: [] },
  { id: "myregistrations-06", scene: several, request: listMyRegistrations("", "family:nueva"), status: 200, body: [] },
  { id: "myregistrations-07", scene: several, request: listMyRegistrations("?tournament_id=x"), status: 422, body: problems({ type: "int_parsing", loc: ["query", "tournament_id"], msg: "Tiene que ser un número entero", input: "x" }) },
  refused("myregistrations-08", several, listMyRegistrations("", "admin")),
  refused("myregistrations-09", several, listMyRegistrations("", "table")),
  refused("myregistrations-10", several, listMyRegistrations("", null)),
  { id: "myregistrations-11", scene: several, request: listMyRegistrations("?category_id=4"), status: 200, body: ids(1, 2, 3, 5, 6) },
];

const into = (category_id: number, athlete_id = 1, who: string | null = "family:ana") => enrollMine({ athlete_id, category_id }, who);
const accepted = (id: string, from: Scene, category_id: number, weigh_in_status = "pending", registrationId = 1): Case => ({
  id, scene: from, request: into(category_id), status: 201, body: { id: registrationId, athlete_id: 1, category_id, weigh_in_status, ...NO_WEIGHTS, registered_by_account_id: 1 },
  after: { registrations: { [registrationId]: { athlete_id: 1, category_id, weigh_in_status: weigh_in_status.toUpperCase(), ...NO_WEIGHTS, registered_by_account_id: 1 } } },
});
const rejected = (id: string, from: Scene, request: Request, status: number, body: object): Case => ({ id, scene: from, request, status, body, count: { registrations: from.registrations!.length } });
const TOO_LIGHT = detail("El peso del atleta es menor al mínimo de la categoría");

const enrolling: Case[] = [
  { ...accepted("myenroll-01", open([], SECRET_ATHLETE), HEAVY), body: { id: 1, athlete: SECRET_SHOWN, category: { id: HEAVY, tournament_id: 1 }, weigh_in_status: "pending", poomsae_absence: null, ...NO_WEIGHTS, registered_by_account_id: 1 } },
  accepted("myenroll-02", open(), POOMSAE, "not_required"),
  accepted("myenroll-03", open([], { birth_date: "2017-01-01" }), FESTIVAL, "not_required"),
  accepted("myenroll-04", open([enrolled(1, POOMSAE, { weigh_in_status: "NOT_REQUIRED" })]), LIGHT, "pending", 2),
  { ...accepted("myenroll-05", open([], {}, { tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline: "2026-11-15 14:00:00.001000" })] }), LIGHT) },
  rejected("myenroll-06", at("OVERDUE"), into(LIGHT), 409, NOT_OPEN),
  rejected("myenroll-07", at("WEIGH_IN"), into(LIGHT), 409, NOT_OPEN),
  rejected("myenroll-08", at("IN_PROGRESS"), into(LIGHT), 409, NOT_OPEN),
  rejected("myenroll-09", at("FINISHED"), into(LIGHT), 409, NOT_OPEN),
  rejected("myenroll-10", at("DRAFT"), into(LIGHT), 404, NO_CATEGORY),
  rejected("myenroll-11", open(), into(LIGHT, 2), 404, NO_ATHLETE),
  { ...rejected("myenroll-12", open([], SECRET_ATHLETE), into(HEAVY, 1, BETO), 404, NO_ATHLETE), absent: PRIVATE },
  rejected("myenroll-13", open(), into(99, 99), 404, NO_ATHLETE),
  rejected("myenroll-14", open(), into(99), 404, NO_CATEGORY),
  rejected("myenroll-15", open(), into(HEAVY), 422, TOO_LIGHT),
  rejected("myenroll-16", at("WEIGH_IN"), into(HEAVY), 409, NOT_OPEN),
  rejected("myenroll-17", open(), into(FEMALE), 422, detail("El género del atleta no coincide con el de la categoría")),
  rejected("myenroll-18", open([enrolled(1, LIGHT)]), into(LIGHT), 409, detail("El atleta ya está inscrito en esta categoría")),
  rejected("myenroll-19", open([enrolled(1, HEAVY)]), into(LIGHT), 409, detail("El atleta ya está inscrito en otra categoría de combate de este torneo")),
  rejected("myenroll-20", open([enrolled(1, FEMALE_POOMSAE)]), into(POOMSAE), 409, detail("El atleta ya está inscrito en otra categoría de poomsae de este torneo")),
  { ...accepted("myenroll-21", open(), LIGHT), request: enrollMine({ athlete_id: 1, category_id: LIGHT, registered_by_account_id: 2, weigh_in_status: "cleared", id: 9 }) },
  rejected("myenroll-22", open(), enrollMine({}), 422, problems(missing("athlete_id", {}), missing("category_id", {}))),
  rejected("myenroll-23", open(), enrollMine({ athlete_id: 0, category_id: "x" }), 422, problems(below("athlete_id", 1, 0), inBody("int_parsing", "category_id", "Tiene que ser un número entero", "x"))),
  ...["admin", "table", null].map((who, index) => ({ ...refused(`myenroll-${24 + index}`, open([], SECRET_ATHLETE), into(HEAVY, 1, who)), count: { registrations: 0 } })),
  { id: "myenroll-27", scene: open(), request: enrollMine("{", null), status: 422, body: BROKEN_JSON },
  { id: "myenroll-28", scene: open([enrolled(1, LIGHT)]), before: [withdrawMine()], request: into(LIGHT), status: 201, body: { id: 2, category_id: LIGHT }, count: { registrations: 1 } },
];

const inLight = (values: Row = {}) => [enrolled(1, LIGHT, values)];
const withdrawn = (id: string, from: Scene): Case => ({ id, scene: from, request: withdrawMine(), status: 204, count: { registrations: from.registrations!.length - 1 } });
const kept = (id: string, status: string): Case => rejected(id, at(status, inLight()), withdrawMine(), 409, NOT_OPEN);

const withdrawing: Case[] = [
  withdrawn("mywithdraw-01", open(inLight({ registered_by_account_id: 1 }))),
  withdrawn("mywithdraw-02", open(inLight())),
  { id: "mywithdraw-03", scene: open(inLight()), before: [withdrawMine()], request: withdrawMine(), status: 404, body: NO_REGISTRATION },
  kept("mywithdraw-04", "OVERDUE"),
  kept("mywithdraw-05", "WEIGH_IN"),
  kept("mywithdraw-06", "IN_PROGRESS"),
  kept("mywithdraw-07", "FINISHED"),
  kept("mywithdraw-08", "DRAFT"),
  rejected("mywithdraw-09", open(inLight()), withdrawMine(1, BETO), 404, NO_REGISTRATION),
  rejected("mywithdraw-10", at("WEIGH_IN", inLight()), withdrawMine(1, BETO), 404, NO_REGISTRATION),
  rejected("mywithdraw-11", open(inLight({ athlete_id: 2, registered_by_account_id: 1 })), withdrawMine(), 404, NO_REGISTRATION),
  rejected("mywithdraw-12", open(inLight()), withdrawMine(99), 404, NO_REGISTRATION),
  rejected("mywithdraw-13", open(inLight()), withdrawMine("abc"), 422, problems(badPathId("registration_id", "abc"))),
  ...["admin", "table", null].map((who, index) => ({ ...refused(`mywithdraw-${14 + index}`, open(inLight()), withdrawMine(1, who)), count: { registrations: 1 } })),
  { ...withdrawn("mywithdraw-17", open([enrolled(1, LIGHT), enrolled(2, POOMSAE), enrolled(3, LIGHT, { athlete_id: 2 })])), after: { registrations: { 2: { category_id: POOMSAE }, 3: { athlete_id: 2 } } } },
];

export const myRegistrations = [...listing, ...enrolling, ...withdrawing];
