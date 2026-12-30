import { above, below, CHALLENGE, empty, EXPIRED, FORBIDDEN, inBody, missing, MISSING_TOKEN, NO_TOURNAMENT, problems } from "./errors.ts";
import { closeRegistration, createTournament, editTournament, listCategories, listTournaments, openRegistration, seeStructure, seeTournament } from "./requests.ts";
import { athlete, type Case, category, detail, NOW_SHOWN, NOW_STORED, registration, type Row, scene, start, tournament } from "./scene.ts";
import { INITIAL_CATEGORY_NAMES, INITIAL_STRUCTURE } from "./structure.ts";

const NEXT_INSTANT = "2026-11-15 14:00:00.000001";
const LAST_WEEK = "2026-11-08 14:00:00.000000";
const NEXT_WEEK = "2026-11-22 14:00:00.000000";
const DAY = "2026-12-20";

const one = (status: string, values: Row = {}, more = {}) => scene({ tournaments: [tournament(1, status, { date: DAY, registration_deadline: null, ...values })], ...more });
const draft = one("DRAFT");
const open = one("REGISTRATION_OPEN", { registration_deadline: NEXT_WEEK });
const weighIn = one("REGISTRATION_OPEN", { registration_deadline: LAST_WEEK });
const running = one("IN_PROGRESS", { registration_deadline: LAST_WEEK });
const finished = one("FINISHED", { registration_deadline: LAST_WEEK });
const enrolled = { athletes: [athlete(1, 1)], registrations: [registration(1)] };

const several = scene({
  tournaments: [
    tournament(1, "FINISHED", { date: "2026-03-01" }),
    tournament(2, "DRAFT", { date: "2027-05-01" }),
    tournament(3, "IN_PROGRESS", { date: "2026-11-15" }),
    tournament(4, "REGISTRATION_OPEN", { date: "2026-12-01", registration_deadline: NEXT_WEEK }),
    tournament(5, "FINISHED", { date: "2025-12-31" }),
  ],
});
const ids = (...values: number[]) => values.map((id) => ({ id }));

const listing: Case[] = [
  { id: "tournaments-01", scene: several, request: listTournaments("chief"), status: 200, body: [{ id: 2, status: "draft" }, { id: 4 }, { id: 3 }, { id: 1 }, { id: 5 }] },
  { id: "tournaments-02", scene: several, request: listTournaments(), status: 200, body: ids(4, 3, 1, 5) },
  { id: "tournaments-03", scene: several, request: listTournaments("table"), status: 200, body: ids(4, 3, 1, 5) },
  { id: "tournaments-04", scene: scene({ tournaments: [3, 1, 2].map((id) => tournament(id, "FINISHED")) }), request: listTournaments(), status: 200, body: ids(1, 2, 3) },
  { id: "tournaments-05", scene: {}, request: listTournaments("admin"), status: 200, body: [] },
  { id: "tournaments-06", scene: draft, request: listTournaments(), status: 200, body: [] },
  { id: "tournaments-07", scene: several, request: listTournaments("expired"), status: 401, body: EXPIRED },
  { id: "tournaments-08", scene: weighIn, request: listTournaments(), status: 200, body: [{ id: 1, status: "weigh_in", registration_deadline: "2026-11-08T14:00:00Z" }] },
];

const withDeadline = (status: string, registration_deadline: string) => one(status, { registration_deadline });

const seeing: Case[] = [
  {
    id: "tournament-01", request: seeTournament(), status: 200, absent: ["closing_emails_queued_at"],
    scene: one("IN_PROGRESS", { registration_deadline: LAST_WEEK, matches_start_at: "2026-12-20 13:00:00.000000", points_gold: 9, points_silver: 5, points_bronze: 2, points_without_fight: 3, points_festival: 4, match_duration_minutes: 12, correction_window_minutes: 45 }),
    body: {
      id: 1, name: "Copa 1", date: DAY, location: "El Alto", status: "in_progress", registration_deadline: "2026-11-08T14:00:00Z", matches_start_at: "2026-12-20T13:00:00Z", match_duration_minutes: 12,
      correction_window_minutes: 45, points_gold: 9, points_silver: 5, points_bronze: 2, points_without_fight: 3, points_festival: 4,
    },
  },
  { id: "tournament-02", scene: draft, request: seeTournament(99, "admin"), status: 404, body: NO_TOURNAMENT },
  { id: "tournament-03", scene: draft, request: seeTournament(), status: 404, body: NO_TOURNAMENT },
  { id: "tournament-04", scene: draft, request: seeTournament(1, "table"), status: 404, body: NO_TOURNAMENT },
  { id: "tournament-05", scene: draft, request: seeTournament(1, "chief"), status: 200, body: { id: 1, status: "draft", registration_deadline: null, matches_start_at: null } },
  { id: "tournament-06", scene: withDeadline("REGISTRATION_OPEN", NOW_STORED), request: seeTournament(), status: 200, body: { status: "weigh_in", registration_deadline: NOW_SHOWN } },
  { id: "tournament-07", scene: withDeadline("REGISTRATION_OPEN", NEXT_INSTANT), request: seeTournament(), status: 200, body: { status: "registration_open" } },
  { id: "tournament-08", scene: withDeadline("DRAFT", LAST_WEEK), request: seeTournament(1, "admin"), status: 200, body: { status: "draft" } },
  { id: "tournament-09", scene: finished, request: seeTournament(), status: 200, body: { status: "finished" } },
  { id: "tournament-10", scene: one("FINISHED", { registration_deadline: "2026-11-08 14:00:00.120000", matches_start_at: "2026-12-20 13:00:00.000001" }), request: seeTournament(), status: 200, body: { registration_deadline: "2026-11-08T14:00:00.120000Z", matches_start_at: "2026-12-20T13:00:00.000001Z" } },
];

const copa = { name: "Copa Nueva", date: DAY, location: "Cochabamba" };
const LONGEST = "🥋".repeat(150);

const creating: Case[] = [
  {
    id: "newtournament-01", scene: scene(), request: createTournament(copa), status: 201,
    body: {
      id: 2, ...copa, status: "draft", registration_deadline: null, matches_start_at: null, match_duration_minutes: 10, correction_window_minutes: 30,
      points_gold: 7, points_silver: 3, points_bronze: 1, points_without_fight: 1, points_festival: 7,
    },
    after: {
      tournaments: { 2: { ...copa, status: "DRAFT", closing_emails_queued_at: null } },
      areas: { 3: { tournament_id: 2, name: "Área 1", color: "#1E88E5" }, 4: { tournament_id: 2, name: "Área 2", color: "#43A047" } },
      categories: { 2: { tournament_id: 2, age_label: "Festival", gender: "MALE", weight_position: 0, area_id: null }, 243: { discipline: "POOMSAE", gender: "FEMALE", age_label: "Senior", weight_position: null } },
    },
  },
  { id: "newtournament-02", scene: {}, before: [createTournament(copa)], request: seeStructure(1, "admin"), status: 200, body: INITIAL_STRUCTURE },
  { id: "newtournament-03", scene: {}, before: [createTournament(copa)], request: listCategories("?tournament_id=1", "admin"), status: 200, body: INITIAL_CATEGORY_NAMES.map((name, index) => ({ id: index + 1, name, rounds_to_win: 2, area_id: null, has_bracket: false })) },
  { id: "newtournament-04", scene: {}, request: createTournament({ ...copa, name: "  Copa Nueva ", location: " Oruro\n" }), status: 201, body: { name: "Copa Nueva", location: "Oruro" }, after: { tournaments: { 1: { name: "Copa Nueva", location: "Oruro" } } } },
  { id: "newtournament-05", scene: {}, request: createTournament({ ...copa, name: "   " }), status: 422, body: problems(empty("name", "   ")) },
  { id: "newtournament-06", scene: {}, request: createTournament({ ...copa, name: ` ${LONGEST} ` }), status: 201, body: { name: LONGEST } },
  { id: "newtournament-07", scene: {}, request: createTournament({ ...copa, location: "x".repeat(151) }), status: 422, body: problems(inBody("string_too_long", "location", "Puede tener hasta 150 caracteres", "x".repeat(151), { max_length: 150 })) },
  { id: "newtournament-08", scene: {}, request: createTournament({ ...copa, id: 77, status: "finished", points_gold: 5, registration_deadline: "2026-12-01T00:00:00Z" }), status: 201, body: { id: 1, status: "draft", points_gold: 7, registration_deadline: null } },
  { id: "newtournament-09", scene: scene(), request: createTournament({ ...copa, name: "Copa 1" }), status: 201, body: { id: 2, name: "Copa 1" } },
  { id: "newtournament-10", scene: {}, request: createTournament({ ...copa, date: "2020-01-01" }), status: 201, body: { date: "2020-01-01" } },
  { id: "newtournament-11", scene: {}, request: createTournament({}), status: 422, body: problems(missing("name", {}), missing("date", {}), missing("location", {})) },
  { id: "newtournament-12", scene: scene(), request: createTournament(copa, "table"), status: 403, body: FORBIDDEN },
  { id: "newtournament-13", scene: scene(), request: createTournament(copa, null), status: 401, body: MISSING_TOKEN, headers: CHALLENGE },
];

const POINTS_ONLY_IN_DRAFT = detail("Los puntos del ranking solo se cambian con el torneo en preparación");
const YEAR_IS_FIXED = detail("Con atletas inscritos el torneo no puede pasar a otro año: la edad de cada uno se cuenta por el año del torneo");
const DURATION_ONLY_IN_DRAFT = detail("La duración de los combates solo se cambia con el torneo en preparación");
const WINDOW_ONLY_IN_DRAFT = detail("El plazo para corregir combates solo se cambia con el torneo en preparación");
const START_ONLY_BEFORE = detail("La hora de inicio de los combates solo se cambia antes de iniciar el torneo");
const DEADLINE_IS_FIXED = detail("La fecha límite de inscripción solo se cambia en preparación o con las inscripciones abiertas");
const DEADLINE_IS_NEEDED = detail("Con las inscripciones abiertas la fecha límite no puede quedar vacía");
const DEADLINE_IS_PAST = detail("La fecha límite de inscripción debe ser futura");
const DEADLINE_AFTER_DAY = detail("La fecha límite de inscripción debe ser anterior al día del torneo (en UTC)");
const cannotBeEmpty = (...names: string[]) => detail(`Estos campos no pueden quedar vacíos: ${names.join(", ")}`);

const POINTS = ["points_gold", "points_silver", "points_bronze", "points_without_fight", "points_festival"];
const everyPoint = (value: unknown) => Object.fromEntries(POINTS.map((name) => [name, value]));
const everything = {
  points_gold: 10, points_silver: 6, points_bronze: 4, points_without_fight: 2, points_festival: 8, matches_start_at: "2027-02-14T09:00:00-04:00", match_duration_minutes: 15,
  correction_window_minutes: 60, name: "Copa Editada", date: "2027-02-14", location: "Tarija", registration_deadline: "2027-02-01T18:30:00-04:00",
};
const PLAIN_DATE_ERROR = { type: "date_type", loc: ["body", "date"], msg: "Tiene que ser una fecha AAAA-MM-DD", input: true };
const notMoment = (field: string) => ({ type: "datetime_type", loc: ["body", field], msg: "Tiene que ser una fecha y hora ISO 8601", input: true });
const twoTournaments = one("DRAFT", {}, { tournaments: [tournament(1, "DRAFT", { date: DAY, registration_deadline: null }), tournament(2, "IN_PROGRESS")], categories: [category(1, { tournament_id: 2 })], ...enrolled });
const untouched = (values: Row) => ({ tournaments: { 1: values } });

const editing: Case[] = [
  { id: "edit-01", scene: open, request: editTournament({}), status: 200, body: { id: 1, name: "Copa 1", date: DAY, status: "registration_open", registration_deadline: "2026-11-22T14:00:00Z", points_gold: 7 } },
  {
    id: "edit-02", scene: draft, request: editTournament(everything, "chief"), status: 200, body: { ...everything, status: "draft", matches_start_at: "2027-02-14T13:00:00Z", registration_deadline: "2027-02-01T22:30:00Z" },
    after: untouched({ ...everything, status: "DRAFT", matches_start_at: "2027-02-14 13:00:00.000000", registration_deadline: "2027-02-01 22:30:00.000000" }),
  },
  { id: "edit-03", scene: one("DRAFT", { registration_deadline: NEXT_WEEK, matches_start_at: "2026-12-20 13:00:00.000000" }), request: editTournament({ matches_start_at: null, registration_deadline: null }), status: 200, body: { matches_start_at: null, registration_deadline: null }, after: untouched({ matches_start_at: null, registration_deadline: null }) },
  { id: "edit-04", scene: draft, request: editTournament({ location: null, date: null, name: null, correction_window_minutes: null, match_duration_minutes: null, ...everyPoint(null) }), status: 422, body: cannotBeEmpty(...POINTS, "match_duration_minutes", "correction_window_minutes", "name", "date", "location") },
  { id: "edit-05", scene: draft, request: editTournament({ points_gold: 1000, points_silver: 0 }), status: 200, body: { points_gold: 1000, points_silver: 0, points_bronze: 1 } },
  { id: "edit-06", scene: draft, request: editTournament({ points_festival: 1001, points_gold: -1 }), status: 422, body: problems(below("points_gold", 0, -1), above("points_festival", 1000, 1001)) },
  { id: "edit-07", scene: draft, request: editTournament({ match_duration_minutes: 1, correction_window_minutes: 1 }), status: 200, body: { match_duration_minutes: 1, correction_window_minutes: 1 } },
  { id: "edit-08", scene: draft, request: editTournament({ match_duration_minutes: 60, correction_window_minutes: 240 }), status: 200, body: { match_duration_minutes: 60, correction_window_minutes: 240 } },
  { id: "edit-09", scene: draft, request: editTournament({ match_duration_minutes: 0, correction_window_minutes: 0 }), status: 422, body: problems(below("match_duration_minutes", 1, 0), below("correction_window_minutes", 1, 0)) },
  { id: "edit-10", scene: draft, request: editTournament({ match_duration_minutes: 61, correction_window_minutes: 241 }), status: 422, body: problems(above("match_duration_minutes", 60, 61), above("correction_window_minutes", 240, 241)) },
  {
    id: "edit-11", scene: draft, request: editTournament({ status: "finished", registration_deadline: true, location: "", date: true, name: "", correction_window_minutes: 0, match_duration_minutes: 0, matches_start_at: true, ...everyPoint(-1) }), status: 422,
    body: problems(...POINTS.map((name) => below(name, 0, -1)), notMoment("matches_start_at"), below("match_duration_minutes", 1, 0), below("correction_window_minutes", 1, 0), empty("name", ""), PLAIN_DATE_ERROR, empty("location", ""), notMoment("registration_deadline"), inBody("extra_forbidden", "status", "Este campo no existe", "finished")),
  },
  { id: "edit-12", scene: open, request: editTournament({ points_bronze: 1 }), status: 409, body: POINTS_ONLY_IN_DRAFT },
  { id: "edit-13", scene: { ...open, ...enrolled }, request: editTournament({ date: "2027-01-10", points_gold: 9 }), status: 409, body: POINTS_ONLY_IN_DRAFT },
  { id: "edit-14", scene: { ...open, ...enrolled }, request: editTournament({ date: "2027-01-10" }), status: 409, body: YEAR_IS_FIXED, after: untouched({ date: DAY }) },
  { id: "edit-15", scene: { ...open, ...enrolled }, request: editTournament({ date: "2026-12-31" }), status: 200, body: { date: "2026-12-31" } },
  { id: "edit-16", scene: twoTournaments, request: editTournament({ date: "2027-01-10" }), status: 200, body: { date: "2027-01-10" } },
  { id: "edit-17", scene: { ...running, ...enrolled }, request: editTournament({ match_duration_minutes: 12, date: "2027-01-10" }), status: 409, body: YEAR_IS_FIXED },
  { id: "edit-18", scene: open, request: editTournament({ correction_window_minutes: 45, match_duration_minutes: 12 }), status: 409, body: DURATION_ONLY_IN_DRAFT },
  { id: "edit-19", scene: running, request: editTournament({ matches_start_at: null, correction_window_minutes: 45 }), status: 409, body: WINDOW_ONLY_IN_DRAFT },
  { id: "edit-20", scene: weighIn, request: editTournament({ matches_start_at: "2026-12-20T09:00:00-04:00" }), status: 200, body: { status: "weigh_in", matches_start_at: "2026-12-20T13:00:00Z" } },
  { id: "edit-21", scene: running, request: editTournament({ registration_deadline: "2026-12-01T00:00:00Z", matches_start_at: "2026-12-20T09:00:00-04:00" }), status: 409, body: START_ONLY_BEFORE },
  { id: "edit-22", scene: finished, request: editTournament({ matches_start_at: null }), status: 409, body: START_ONLY_BEFORE },
  { id: "edit-23", scene: weighIn, request: editTournament({ registration_deadline: "2026-12-01T00:00:00Z" }), status: 409, body: DEADLINE_IS_FIXED },
  { id: "edit-24", scene: open, request: editTournament({ registration_deadline: null }), status: 422, body: DEADLINE_IS_NEEDED },
  { id: "edit-25", scene: draft, request: editTournament({ registration_deadline: NOW_SHOWN }), status: 422, body: DEADLINE_IS_PAST },
  { id: "edit-26", scene: draft, request: editTournament({ registration_deadline: "2026-11-15T14:00:00.000001Z" }), status: 200, body: { registration_deadline: "2026-11-15T14:00:00.000001Z" }, after: untouched({ registration_deadline: NEXT_INSTANT }) },
  { id: "edit-27", scene: draft, request: editTournament({ registration_deadline: "2026-12-19T23:59:59.999999Z" }), status: 200, body: { registration_deadline: "2026-12-19T23:59:59.999999Z" } },
  { id: "edit-28", scene: draft, request: editTournament({ registration_deadline: "2026-12-20T00:00:00Z" }), status: 422, body: DEADLINE_AFTER_DAY },
  { id: "edit-29", scene: draft, request: editTournament({ registration_deadline: "2026-12-19T20:00:00-04:00" }), status: 422, body: DEADLINE_AFTER_DAY },
  { id: "edit-30", scene: one("DRAFT", { date: "2026-11-01" }), request: editTournament({ registration_deadline: "2026-11-08T14:00:00Z" }), status: 422, body: DEADLINE_IS_PAST },
  { id: "edit-31", scene: open, request: editTournament({ date: "2026-11-22" }), status: 422, body: DEADLINE_AFTER_DAY },
  { id: "edit-32", scene: weighIn, request: editTournament({ date: "2026-11-08" }), status: 200, body: { date: "2026-11-08", status: "weigh_in" } },
  { id: "edit-33", scene: open, request: editTournament({ date: "2027-01-10", registration_deadline: "2027-01-05T00:00:00Z" }), status: 200, body: { date: "2027-01-10", registration_deadline: "2027-01-05T00:00:00Z" } },
  { id: "edit-34", scene: one("DRAFT", { registration_deadline: NEXT_WEEK }), request: editTournament({ date: "2026-11-20", registration_deadline: null }), status: 200, body: { date: "2026-11-20", registration_deadline: null } },
  { id: "edit-35", scene: { ...finished, ...enrolled }, request: editTournament({ name: "Copa Corregida", location: "Sucre", date: "2026-12-21" }), status: 200, body: { name: "Copa Corregida", location: "Sucre", date: "2026-12-21", status: "finished" } },
  { id: "edit-36", scene: open, request: editTournament({ registration_deadline: "2026-12-10T00:00:00Z" }), status: 200, body: { status: "registration_open", registration_deadline: "2026-12-10T00:00:00Z" } },
  { id: "edit-37", scene: draft, request: editTournament({ name: null }, "admin", 99), status: 404, body: NO_TOURNAMENT },
  { id: "edit-38", scene: draft, request: editTournament({ name: "" }, "admin", 99), status: 422, body: problems(empty("name", "")) },
  { id: "edit-39", scene: draft, request: editTournament({ date: null, registration_deadline: "2026-11-08T14:00:00Z" }), status: 422, body: cannotBeEmpty("date") },
  { id: "edit-40", scene: draft, request: editTournament({ name: "  Copa Nueva " }), status: 200, body: { name: "Copa Nueva" }, after: untouched({ name: "Copa Nueva" }) },
  { id: "edit-41", scene: draft, request: editTournament({ name: "  " }), status: 422, body: problems(empty("name", "  ")) },
  { id: "edit-42", scene: draft, request: editTournament({ name: "Copa Nueva" }, "table"), status: 403, body: FORBIDDEN },
  { id: "edit-43", scene: draft, request: editTournament({ name: "Copa Nueva" }, null), status: 401, body: MISSING_TOKEN, headers: CHALLENGE },
  { id: "edit-44", scene: draft, request: editTournament({ name: "Copa Nueva", registration_deadline: "2026-11-08T14:00:00Z" }), status: 422, body: DEADLINE_IS_PAST, after: untouched({ name: "Copa 1", registration_deadline: null }) },
  { id: "edit-45", scene: one("DRAFT", { matches_start_at: "2026-12-20 13:00:00.000000" }), request: editTournament({ registration_deadline: "2026-12-10T00:00:00Z" }), status: 200, body: { matches_start_at: "2026-12-20T13:00:00Z" }, after: untouched({ matches_start_at: "2026-12-20 13:00:00.000000", registration_deadline: "2026-12-10 00:00:00.000000" }) },
  { id: "edit-46", scene: one("DRAFT", { registration_deadline: "2026-12-25 00:00:00.000000" }), request: editTournament({ name: "Copa Nueva" }), status: 200, body: { name: "Copa Nueva", registration_deadline: "2026-12-25T00:00:00Z" } },
];

const NOT_DRAFT = detail("Solo se pueden abrir las inscripciones de un torneo en preparación");
const NEEDS_DEADLINE = detail("Primero hay que fijar una fecha límite de inscripción futura");

const opening: Case[] = [
  { id: "open-01", scene: withDeadline("DRAFT", NEXT_WEEK), request: openRegistration(1, "chief"), status: 200, body: { id: 1, status: "registration_open", registration_deadline: "2026-11-22T14:00:00Z" }, after: untouched({ status: "REGISTRATION_OPEN" }) },
  { id: "open-02", scene: draft, request: openRegistration(), status: 409, body: NEEDS_DEADLINE, after: untouched({ status: "DRAFT" }) },
  { id: "open-03", scene: withDeadline("DRAFT", NOW_STORED), request: openRegistration(), status: 409, body: NEEDS_DEADLINE },
  { id: "open-04", scene: withDeadline("DRAFT", NEXT_INSTANT), request: openRegistration(), status: 200, body: { status: "registration_open" } },
  { id: "open-05", scene: open, request: openRegistration(), status: 409, body: NOT_DRAFT },
  { id: "open-06", scene: weighIn, request: openRegistration(), status: 409, body: NOT_DRAFT },
  { id: "open-07", scene: draft, request: openRegistration(99), status: 404, body: NO_TOURNAMENT },
  { id: "open-08", scene: withDeadline("DRAFT", NEXT_WEEK), request: openRegistration(1, "table"), status: 403, body: FORBIDDEN },
  { id: "open-09", scene: withDeadline("DRAFT", NEXT_WEEK), request: openRegistration(1, null), status: 401, body: MISSING_TOKEN, headers: CHALLENGE },
];

const NOT_OPEN = detail("Las inscripciones no están abiertas");

const closing: Case[] = [
  { id: "close-01", scene: open, request: closeRegistration(1, "chief"), status: 200, body: { id: 1, status: "weigh_in", registration_deadline: NOW_SHOWN }, after: untouched({ status: "REGISTRATION_OPEN", registration_deadline: NOW_STORED }) },
  { id: "close-02", scene: withDeadline("REGISTRATION_OPEN", NOW_STORED), request: closeRegistration(), status: 409, body: NOT_OPEN },
  { id: "close-03", scene: weighIn, request: closeRegistration(), status: 409, body: NOT_OPEN, after: untouched({ registration_deadline: LAST_WEEK }) },
  { id: "close-04", scene: withDeadline("DRAFT", NEXT_WEEK), request: closeRegistration(), status: 409, body: NOT_OPEN },
  { id: "close-05", scene: running, request: closeRegistration(), status: 409, body: NOT_OPEN },
  { id: "close-06", scene: open, request: closeRegistration(99), status: 404, body: NO_TOURNAMENT },
  { id: "close-07", scene: open, request: closeRegistration(1, "table"), status: 403, body: FORBIDDEN },
  { id: "close-08", scene: open, request: closeRegistration(1, null), status: 401, body: MISSING_TOKEN, headers: CHALLENGE },
  { id: "close-09", scene: open, before: [closeRegistration()], request: start(), status: 200, body: { status: "in_progress", registration_deadline: NOW_SHOWN } },
];

export const tournaments = [...listing, ...seeing, ...creating, ...editing, ...opening, ...closing];
