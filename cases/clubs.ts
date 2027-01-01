import { BROKEN_JSON, empty, FORBIDDEN, inBody, missing, MISSING_TOKEN, NO_CLUB, notText, problems } from "./errors.ts";
import { createClub, editClub, listClubs, seeClub } from "./requests.ts";
import { athlete, type Case, detail, fourFighters, points, ranking, scene } from "./scene.ts";

const HALF_EMOJI = "\ud800";
const NAME_TAKEN = detail("Ya existe un club con ese nombre");
const ZORROS = { id: 1, name: "Zorros" };
const twoWords = { clubs: [{ id: 1, name: "Zorros" }, { id: 2, name: "Dojang Central" }] };
const unchanged = { clubs: { 1: { name: "Zorros" } } };
const secretAthlete = { ...athlete(1, 1), name: "Mateo Quispe", ci: "7654321-1A", birth_date: "2013-03-07", weight_kg: 41.3, height_cm: 163 };
const PRIVATE = ["Mateo", "7654321", "2013-03-07", "41.3", "163", "athletes", "ci\"", "weight_kg"];

const seeing: Case[] = [
  { id: "clubs-01", scene: scene(), request: listClubs(), status: 200, body: [ZORROS, { id: 3, name: "aguila" }, { id: 2, name: "Águila" }] },
  { id: "clubs-02", scene: {}, request: listClubs(), status: 200, body: [] },
  { id: "clubs-03", scene: scene(), request: listClubs("expired"), status: 200, body: [{ id: 1 }, { id: 3 }, { id: 2 }] },
  { id: "clubs-04", scene: scene({ athletes: [secretAthlete] }), request: listClubs(), status: 200, body: [{ id: 1 }, { id: 3 }, { id: 2 }], absent: PRIVATE },
  { id: "club-01", scene: scene({ athletes: [secretAthlete] }), request: seeClub(2), status: 200, body: { id: 2, name: "Águila" }, absent: PRIVATE },
  { id: "club-02", scene: scene(), request: seeClub(99), status: 404, body: NO_CLUB },
  { id: "club-03", scene: scene(), request: seeClub(1, "garbage"), status: 200, body: ZORROS },
  { id: "club-04", scene: scene(), request: seeClub("abc"), status: 422, body: problems({ type: "int_parsing", loc: ["path", "club_id"], msg: "Tiene que ser un número entero", input: "abc" }) },
  { id: "club-05", scene: scene(), request: seeClub(0), status: 404, body: NO_CLUB },
];

const created = (id: string, sent: string, name = sent): Case => ({ id, scene: scene(), request: createClub({ name: sent }), status: 201, body: { id: 4, name }, after: { clubs: { 4: { name } } } });

const creating: Case[] = [
  created("newclub-01", "Cóndores"),
  created("newclub-02", "  Cóndores del Sur ", "Cóndores del Sur"),
  { id: "newclub-03", scene: scene(), request: createClub({ name: "Águila" }), status: 409, body: NAME_TAKEN },
  { id: "newclub-04", scene: scene(), request: createClub({ name: " Zorros " }), status: 409, body: NAME_TAKEN },
  { id: "newclub-05", scene: scene(), request: createClub({ name: "zorros" }), status: 409, body: NAME_TAKEN },
  created("newclub-06", ` ${"x".repeat(120)} `, "x".repeat(120)),
  { id: "newclub-07", scene: scene(), request: createClub({ name: "x".repeat(121) }), status: 422, body: problems(inBody("string_too_long", "name", "Puede tener hasta 120 caracteres", "x".repeat(121), { max_length: 120 })) },
  { id: "newclub-08", scene: scene(), request: createClub({ name: "   " }), status: 422, body: problems(empty("name", "   ")) },
  { id: "newclub-09", scene: scene(), request: createClub({ name: null }), status: 422, body: problems(notText("name", null)) },
  { id: "newclub-10", scene: scene(), request: createClub({}), status: 422, body: problems(missing("name", {})) },
  { id: "newclub-11", scene: scene(), request: createClub({ id: 1, name: "Cóndores" }), status: 201, body: { id: 4, name: "Cóndores" }, after: unchanged },
  { id: "newclub-12", scene: scene(), request: createClub({ name: "Cóndores" }, "table"), status: 403, body: FORBIDDEN },
  { id: "newclub-13", scene: scene(), request: createClub({ name: "Cóndores" }, null), status: 401, body: MISSING_TOKEN },
  { id: "newclub-14", scene: scene(), request: createClub({ name: "Cóndores" }, "chief"), status: 201, body: { id: 4, name: "Cóndores" } },
  { id: "newclub-15", scene: scene(), request: createClub({ name: HALF_EMOJI }), status: 422, body: problems(notText("name", HALF_EMOJI)) },
  created("newclub-16", "🥋".repeat(120)),
  { id: "newclub-18", scene: scene(), request: createClub({ name: "ZÓRROS" }), status: 409, body: NAME_TAKEN },
  { id: "newclub-19", scene: twoWords, request: createClub({ name: "dojang   central" }), status: 409, body: NAME_TAKEN },
  created("newclub-20", "Zorros 2"),
  { id: "newclub-17", scene: scene(), request: createClub("{", null), status: 422, body: BROKEN_JSON },
];

const edited = (id: string, body: object, name: string): Case => ({ id, scene: scene(), request: editClub(body), status: 200, body: { id: 1, name }, after: { clubs: { 1: { name }, 2: { name: "Águila" } } } });

const editing: Case[] = [
  edited("editclub-01", { name: " Cóndores " }, "Cóndores"),
  edited("editclub-02", {}, "Zorros"),
  edited("editclub-03", { name: null }, "Zorros"),
  edited("editclub-04", { name: "Zorros" }, "Zorros"),
  { id: "editclub-05", scene: scene(), request: editClub({ name: "Águila" }), status: 409, body: NAME_TAKEN, after: unchanged },
  { id: "editclub-06", scene: scene(), request: editClub({ name: "ÁGUILA" }), status: 409, body: NAME_TAKEN, after: unchanged },
  { id: "editclub-15", scene: twoWords, request: editClub({ name: "Dójang  Central" }), status: 409, body: NAME_TAKEN, after: unchanged },
  edited("editclub-16", { name: "ZÓRROS" }, "ZÓRROS"),
  { id: "editclub-07", scene: scene(), request: editClub({ name: "Cóndores" }, "admin", 99), status: 404, body: NO_CLUB },
  { id: "editclub-08", scene: scene(), request: editClub({ name: "" }, "admin", 99), status: 422, body: problems(empty("name", "")) },
  { id: "editclub-09", scene: scene(), request: editClub({ name: "Zorros" }, "admin", 99), status: 404, body: NO_CLUB },
  { id: "editclub-10", scene: scene(), request: editClub({ name: "Cóndores" }, "table"), status: 403, body: FORBIDDEN, after: unchanged },
  { id: "editclub-11", scene: scene(), request: editClub({ name: "Cóndores" }, null), status: 401, body: MISSING_TOKEN, after: unchanged },
  { id: "editclub-12", scene: fourFighters(points(1), points(3), points(3)), before: [ranking(), editClub({ name: "Cóndores" }, "admin", 3)], request: ranking(), status: 200, body: [{ club_id: 3, club_name: "Cóndores" }, { club_id: 1, club_name: "Zorros" }] },
  edited("editclub-13", { id: 9 }, "Zorros"),
  { id: "editclub-14", scene: scene(), request: editClub("{", null), status: 422, body: BROKEN_JSON },
];

export const clubs = [...seeing, ...creating, ...editing];
