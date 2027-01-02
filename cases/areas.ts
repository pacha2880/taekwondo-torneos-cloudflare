import { HALF_EMOJI } from "./athletes.ts";
import { NEXT_WEEK } from "./athlete_update.ts";
import { BROKEN_JSON, badPathId, empty, EXPIRED, FORBIDDEN, inBody, missing, MISSING_TOKEN, NO_AREA, NO_TOURNAMENT, notText, problems, tooLong } from "./errors.ts";
import { createArea, deleteArea, editArea, listAreas } from "./requests.ts";
import { athlete, bracket, type Case, category, detail, match, points, registration, type Request, round, type Row, type Scene, scene, tournament } from "./scene.ts";

const NAME_TAKEN = detail("Ya hay un área con ese nombre en el torneo");
export const area = (id: number, values: Row = {}): Row => ({ id, tournament_id: 1, name: `Área ${id}`, color: "#1E88E5", ...values });
export const OTHER_TOURNAMENT = 2;
export const EMPTY_AREA = 3;
export const FOREIGN_AREA = 4;
export const FOREIGN_CATEGORY = 9;
export const FOREIGN_DIVISION = 3;
export const EXHIBITION = 4;
export const READY: Row = { phase: "READY", red_inspected: 1, blue_inspected: 1 };
export const CALLED: Row = { phase: "CALLED", red_inspected: 1, blue_inspected: 0 };

function withFightersRegistered(from: Scene): Scene {
  const { matches, brackets, categories, registrations = [] } = from;
  const all = [...registrations];
  for (const { bracket_id, athlete_red_id, athlete_blue_id } of matches!) {
    const { category_id, tournament_id } = brackets!.find(({ id }) => id === bracket_id)!;
    const registeredIn = category_id ?? categories!.find((category) => category.tournament_id === tournament_id)!.id!;
    for (const athlete_id of [athlete_red_id, athlete_blue_id])
      if (athlete_id != null && !all.some((row) => row.athlete_id === athlete_id && row.category_id === registeredIn)) all.push(registration(Math.max(0, ...all.map(({ id }) => Number(id))) + 1, { athlete_id, category_id: registeredIn }));
  }
  return { ...from, registrations: all };
}

export const hall = (matches: Row[], more: Scene = {}, status = "IN_PROGRESS"): Scene =>
  withFightersRegistered(scene({
    tournaments: [tournament(1, status), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")],
    age_divisions: [{ id: 1, tournament_id: 1, position: 0, name: "Festival", from_age: 0 }, { id: 2, tournament_id: 1, position: 1, name: "Cadete", from_age: 10 }, { id: FOREIGN_DIVISION, tournament_id: OTHER_TOURNAMENT, position: 1, name: "Cadete", from_age: 10 }],
    areas: [area(1), area(2), area(EMPTY_AREA), area(FOREIGN_AREA, { tournament_id: OTHER_TOURNAMENT })],
    athletes: [athlete(1, 1), athlete(2, 2)],
    categories: [category(1, { area_id: 1 }), category(2, { area_id: 2 }), category(3), category(FOREIGN_CATEGORY, { tournament_id: OTHER_TOURNAMENT, age_division_id: FOREIGN_DIVISION, grade_group_id: null })],
    brackets: [1, 2, 3].map((id) => bracket(8, { id, category_id: id })).concat(bracket(2, { id: EXHIBITION, category_id: null, name: "Exhibición 1" })),
    matches,
    ...more,
  }));
export const queued = (id: number, bracket_id: number, area_id: number | null, queue_position: number | null, values: Row = {}): Row => match(id, 1, id, 1, 2, { bracket_id, area_id, queue_position, ...values });
export const pending = (area_id: number, ...idsWithBracket: [id: number, bracket: number][]) => idsWithBracket.map(([id, bracket_id], index) => queued(id, bracket_id, area_id, index + 1));
export const inCombat = (...matchIds: number[]) => matchIds.map((id) => round(id, id, 1, 5, 3, 1));
export const queuesAre = (idsByArea: Record<number, number[]>): Record<number, Row> =>
  Object.fromEntries(Object.entries(idsByArea).flatMap(([area_id, ids]) => ids.map((id, index) => [id, { area_id: Number(area_id), queue_position: index + 1 }])));
export const OUT_OF_THE_QUEUES = { area_id: null, queue_position: null };
export const refusedTo = (id: string, scene: Scene, request: Request, after: Case["after"]): Case => ({ id, scene, request, status: request.who === null ? 401 : 403, body: request.who === null ? MISSING_TOKEN : FORBIDDEN, after });

const twoTournaments = (status = "IN_PROGRESS") => hall([], { areas: [area(1, { name: "Tatami B" }), area(2, { name: "Tatami A", color: "#43a047" }), area(FOREIGN_AREA, { tournament_id: OTHER_TOURNAMENT, name: "Tatami Z" })], categories: [], brackets: [] }, status);
const FIRST = { id: 1, tournament_id: 1, name: "Tatami B", color: "#1E88E5" };
const SECOND = { id: 2, tournament_id: 1, name: "Tatami A", color: "#43a047" };

const listing: Case[] = [
  { id: "areas-01", scene: twoTournaments(), request: listAreas(), status: 200, body: [FIRST, SECOND] },
  { id: "areas-02", scene: hall([], { areas: [area(FOREIGN_AREA, { tournament_id: OTHER_TOURNAMENT })], categories: [], brackets: [] }), request: listAreas(), status: 200, body: [] },
  { id: "areas-03", scene: twoTournaments(), request: listAreas(99), status: 404, body: NO_TOURNAMENT },
  { id: "areas-04", scene: twoTournaments("DRAFT"), request: listAreas(), status: 404, body: NO_TOURNAMENT },
  { id: "areas-05", scene: twoTournaments("DRAFT"), request: listAreas(1, "table"), status: 404, body: NO_TOURNAMENT },
  { id: "areas-06", scene: twoTournaments("DRAFT"), request: listAreas(1, "chief"), status: 200, body: [FIRST, SECOND] },
  { id: "areas-07", scene: twoTournaments(), request: listAreas(1, "expired"), status: 401, body: EXPIRED },
  { id: "areas-08", scene: twoTournaments(), request: listAreas("abc"), status: 422, body: problems(badPathId("tournament_id", "abc")) },
];

const NEW_ID = 5;
const RED = "#E53935";
const saved = (id: string, body: object, stored: Row = {}, { status = "IN_PROGRESS", who = "admin" } = {}): Case => {
  const row = { id: NEW_ID, tournament_id: 1, name: "Tatami C", color: RED, ...stored };
  return { id, scene: twoTournaments(status), request: createArea({ name: "Tatami C", color: RED, ...body }, who), status: 201, body: row, after: { areas: { [NEW_ID]: row, 1: FIRST } } };
};
const notCreated = (id: string, body: unknown, status: number, answer: object, tournamentId = 1): Case => ({ id, scene: twoTournaments(), request: createArea(body, "admin", tournamentId), status, body: answer, after: { areas: { 1: FIRST, 2: SECOND } } });
const badColor = (input: string) => inBody("string_pattern_mismatch", "color", "No tiene el formato esperado", input, { pattern: "^#[0-9A-Fa-f]{6}$" });
const withBadColor = (id: string, color: string) => notCreated(id, { name: "Tatami C", color }, 422, problems(badColor(color)));

const creating: Case[] = [
  {
    id: "newarea-01", scene: hall(pending(1, [1, 1], [2, 1])), request: createArea({ name: "Tatami C", color: RED }), status: 201, body: { id: NEW_ID, tournament_id: 1, name: "Tatami C", color: RED },
    after: { areas: { [NEW_ID]: { tournament_id: 1, name: "Tatami C", color: RED } }, matches: queuesAre({ 1: [1, 2] }), categories: { 3: { area_id: null } } },
  },
  saved("newarea-02", { name: "  Tatami  C " }, { name: "Tatami  C" }),
  notCreated("newarea-03", { name: "Tatami A", color: RED }, 409, NAME_TAKEN),
  notCreated("newarea-04", { name: " Tatami A ", color: RED }, 409, NAME_TAKEN),
  notCreated("newarea-05", { name: "tatami A", color: RED }, 409, NAME_TAKEN),
  notCreated("newarea-30", { name: "Tatamí A", color: RED }, 409, NAME_TAKEN),
  notCreated("newarea-31", { name: "Tatami   A", color: RED }, 409, NAME_TAKEN),
  saved("newarea-32", { name: "Tatami A 2" }, { name: "Tatami A 2" }),
  saved("newarea-06", { name: "Tatami Z" }, { name: "Tatami Z" }),
  saved("newarea-07", { name: ` ${"🥋".repeat(60)} ` }, { name: "🥋".repeat(60) }),
  notCreated("newarea-08", { name: "x".repeat(61), color: RED }, 422, problems(tooLong("name", 60, "x".repeat(61)))),
  notCreated("newarea-09", { name: "   ", color: RED }, 422, problems(empty("name", "   "))),
  saved("newarea-10", { color: "#abCDef" }, { color: "#abCDef" }),
  withBadColor("newarea-11", "1E88E5"),
  withBadColor("newarea-12", "#123"),
  withBadColor("newarea-13", "#12345g"),
  withBadColor("newarea-14", "#1234567"),
  withBadColor("newarea-15", " #123456"),
  withBadColor("newarea-16", "#123456\n"),
  notCreated("newarea-17", { name: null, color: 5 }, 422, problems(notText("name", null), notText("color", 5))),
  notCreated("newarea-18", {}, 422, problems(missing("name", {}), missing("color", {}))),
  notCreated("newarea-19", { name: "Tatami C", color: RED }, 404, NO_TOURNAMENT, 99),
  notCreated("newarea-20", { name: "Tatami C", color: "rojo" }, 422, problems(badColor("rojo")), 99),
  saved("newarea-21", {}, {}, { status: "DRAFT" }),
  { ...saved("newarea-22", {}), scene: { ...twoTournaments(), tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline: NEXT_WEEK }), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] } },
  saved("newarea-23", {}, {}, { status: "FINISHED" }),
  saved("newarea-24", { id: 1, tournament_id: OTHER_TOURNAMENT }),
  refusedTo("newarea-25", twoTournaments(), createArea({ name: "Tatami C", color: RED }, "table"), { areas: { 2: SECOND } }),
  refusedTo("newarea-26", twoTournaments(), createArea({ name: "Tatami C", color: RED }, null), { areas: { 2: SECOND } }),
  saved("newarea-27", {}, {}, { who: "chief" }),
  { id: "newarea-28", scene: twoTournaments(), request: createArea("{", null), status: 422, body: BROKEN_JSON },
  notCreated("newarea-29", { name: HALF_EMOJI, color: HALF_EMOJI }, 422, problems(notText("name", HALF_EMOJI), notText("color", HALF_EMOJI))),
];

const edited = (id: string, body: object, changes: Row = {}, { status = "IN_PROGRESS", who = "admin" } = {}): Case => ({
  id, scene: twoTournaments(status), request: editArea(body, who), status: 200, body: { ...FIRST, ...changes }, after: { areas: { 1: { ...FIRST, ...changes }, 2: SECOND } },
});
const notEdited = (id: string, body: unknown, status: number, answer: object, areaId = 1): Case => ({ id, scene: twoTournaments(), request: editArea(body, "admin", areaId), status, body: answer, after: { areas: { 1: FIRST, 2: SECOND } } });
const cannotBeEmpty = (names: string) => detail(`Estos campos no pueden quedar vacíos: ${names}`);

const withAnotherAlmostEqual = { scene: { ...twoTournaments(), areas: [...twoTournaments().areas!, area(3, { name: "tatami  b" })] } };

const editing: Case[] = [
  edited("editarea-01", { name: " Central " }, { name: "Central" }),
  edited("editarea-02", { color: RED }, { color: RED }),
  edited("editarea-03", { name: "Central", color: RED }, { name: "Central", color: RED }),
  edited("editarea-04", {}),
  notEdited("editarea-05", { name: null, color: RED }, 422, cannotBeEmpty("name")),
  notEdited("editarea-06", { color: null, name: null }, 422, cannotBeEmpty("name, color")),
  notEdited("editarea-07", { name: null }, 404, NO_AREA, 99),
  edited("editarea-08", { name: "Tatami B" }),
  notEdited("editarea-09", { name: "Tatami A", color: RED }, 409, NAME_TAKEN),
  notEdited("editarea-10", { name: "TATAMI A", color: RED }, 409, NAME_TAKEN),
  notEdited("editarea-24", { name: "Tatamí A", color: RED }, 409, NAME_TAKEN),
  notEdited("editarea-25", { name: "Tatami   A", color: RED }, 409, NAME_TAKEN),
  edited("editarea-26", { name: "TATAMÍ  b" }, { name: "TATAMÍ  b" }),
  { ...edited("editarea-27", { name: " Tatami B ", color: RED }, { color: RED }), ...withAnotherAlmostEqual },
  { ...notEdited("editarea-28", { name: "TATAMI B", color: RED }, 409, NAME_TAKEN), ...withAnotherAlmostEqual },
  { ...edited("editarea-29", { color: RED }, { color: RED }), ...withAnotherAlmostEqual },
  edited("editarea-11", { name: "Tatami Z" }, { name: "Tatami Z" }),
  notEdited("editarea-12", { name: "Tatami A" }, 404, NO_AREA, 99),
  notEdited("editarea-13", { name: "" }, 422, problems(empty("name", "")), 99),
  notEdited("editarea-14", { color: "azul" }, 422, problems(badColor("azul"))),
  edited("editarea-15", { color: RED }, { color: RED }, { status: "FINISHED" }),
  edited("editarea-16", { tournament_id: OTHER_TOURNAMENT }),
  refusedTo("editarea-17", twoTournaments(), editArea({ color: RED }, "table"), { areas: { 1: FIRST } }),
  refusedTo("editarea-18", twoTournaments(), editArea({ color: RED }, null), { areas: { 1: FIRST } }),
  edited("editarea-19", { color: RED }, { color: RED }, { who: "chief" }),
  { id: "editarea-20", scene: twoTournaments(), request: editArea("{", null), status: 422, body: BROKEN_JSON },
  notEdited("editarea-21", { name: HALF_EMOJI }, 422, problems(notText("name", HALF_EMOJI))),
  notEdited("editarea-22", { name: "x".repeat(61) }, 422, problems(tooLong("name", 60, "x".repeat(61)))),
  edited("editarea-23", { color: RED }, { color: RED }, { status: "DRAFT" }),
];

const ONLY_ONE = detail("No se puede borrar la única área del torneo");
const FIGHTING = detail("El área tiene un combate en curso: no se puede borrar");
const alone = (matches: Row[], more: Scene = {}) => hall(matches, { areas: [area(1), area(FOREIGN_AREA, { tournament_id: OTHER_TOURNAMENT })], categories: [category(1, { area_id: 1 })], brackets: [bracket(8)], ...more });
const untouched = { areas: { 1: area(1) }, categories: { 1: { area_id: 1 } } };
const removed = (id: string, scene: Scene, after: Case["after"] = {}, request = deleteArea()): Case => ({ id, scene, request, status: 204, after });
const areaOf = (areas: Record<number, number | null>): Record<number, Row> => Object.fromEntries(Object.entries(areas).map(([id, area_id]) => [id, { area_id }]));

const deleting: Case[] = [
  { id: "delarea-01", scene: alone([]), request: deleteArea(), status: 409, body: ONLY_ONE, after: untouched },
  removed("delarea-02", hall([], {}, "DRAFT"), { categories: areaOf({ 1: null, 2: 2, 3: null }) }),
  { id: "delarea-03", scene: hall([]), before: [deleteArea()], request: listAreas(), status: 200, body: [{ id: 2 }, { id: EMPTY_AREA }] },
  { id: "delarea-04", scene: hall(pending(1, [1, 1], [2, 1]), { round_scores: inCombat(2) }), request: deleteArea(), status: 409, body: FIGHTING, after: { ...untouched, matches: queuesAre({ 1: [1, 2] }) } },
  { id: "delarea-05", scene: alone(pending(1, [1, 1]), { round_scores: inCombat(1) }), request: deleteArea(), status: 409, body: ONLY_ONE, after: untouched },
  removed("delarea-06", hall([...pending(1, [9, 1], [1, 1], [5, 1]), ...pending(2, [2, 2], [3, 2]), ...pending(EMPTY_AREA, [4, 3])]), { matches: queuesAre({ 2: [2, 3], [EMPTY_AREA]: [4, 9, 1, 5] }), categories: areaOf({ 1: EMPTY_AREA, 2: 2 }) }),
  removed("delarea-07", hall([...pending(1, [1, 1]), ...pending(2, [2, 2]), ...pending(EMPTY_AREA, [3, 3])]), { matches: queuesAre({ 2: [2, 1], [EMPTY_AREA]: [3] }), categories: areaOf({ 1: 2 }) }),
  removed("delarea-08", hall(pending(1, [1, 1], [2, 1], [3, 3], [4, 3])), { matches: queuesAre({ 2: [1, 2], [EMPTY_AREA]: [3, 4] }), categories: areaOf({ 1: 2, 3: EMPTY_AREA }) }),
  removed("delarea-09", hall(pending(1, [4, 3], [1, 1], [3, 3], [2, 1])), { matches: queuesAre({ 2: [4, 3], [EMPTY_AREA]: [1, 2] }), categories: areaOf({ 1: EMPTY_AREA, 3: 2 }) }),
  removed("delarea-10", hall([...pending(1, [1, 1]), ...pending(2, [2, 2]), ...pending(EMPTY_AREA, [3, 3], [4, 3], [5, 3]).map((row, index) => (index < 2 ? { ...row, ...points(1) } : row))], { round_scores: inCombat(3, 4, 5) }), { matches: queuesAre({ 2: [2], [EMPTY_AREA]: [3, 4, 5, 1] }) }),
  removed("delarea-11", hall([queued(1, 1, 1, 1, CALLED), queued(2, 1, 1, 2, READY)]), { matches: { 1: { ...CALLED, area_id: 2, queue_position: 1 }, 2: { ...READY, area_id: 2, queue_position: 2 } } }),
  removed("delarea-12", hall([queued(1, 1, 1, 1, points(1)), queued(2, 1, 1, 2)]), { matches: { 1: { ...points(1), ...OUT_OF_THE_QUEUES }, 2: { area_id: 2, queue_position: 1 } } }),
  removed("delarea-13", hall([...pending(1, [1, EXHIBITION], [2, EXHIBITION], [3, 1]), ...pending(EMPTY_AREA, [4, 3])]), { matches: queuesAre({ 2: [1, 2], [EMPTY_AREA]: [4, 3] }), brackets: { [EXHIBITION]: { category_id: null } } }),
  removed("delarea-14", hall([queued(1, 1, 1, 1, points(1))]), { categories: areaOf({ 1: null, 2: 2 }), matches: { 1: OUT_OF_THE_QUEUES } }),
  removed("delarea-15", hall([...pending(1, [1, 2]), ...pending(2, [2, 2])]), { matches: queuesAre({ 2: [2], [EMPTY_AREA]: [1] }), categories: areaOf({ 2: 2 }) }),
  removed("delarea-16", hall([...pending(1, [1, 1]), ...pending(2, [2, 1], [3, 1])]), { matches: queuesAre({ 2: [2, 3], [EMPTY_AREA]: [1] }) }),
  removed("delarea-17", hall(pending(2, [1, 2]), { areas: [area(1, { tournament_id: OTHER_TOURNAMENT }), area(2), area(EMPTY_AREA)], categories: [category(1), category(2, { area_id: 2 }), category(3)] }), { matches: queuesAre({ [EMPTY_AREA]: [1] }) }, deleteArea(2)),
  { id: "delarea-18", scene: hall([]), request: deleteArea(99), status: 404, body: NO_AREA },
  refusedTo("delarea-19", hall(pending(1, [1, 1])), deleteArea(1, "table"), { ...untouched, matches: queuesAre({ 1: [1] }) }),
  refusedTo("delarea-20", hall(pending(1, [1, 1])), deleteArea(1, null), { ...untouched, matches: queuesAre({ 1: [1] }) }),
  removed("delarea-21", hall([]), { categories: areaOf({ 1: null }) }, deleteArea(1, "chief")),
  removed("delarea-22", hall([queued(1, 1, 1, 1, points(1))], {}, "FINISHED"), { matches: { 1: OUT_OF_THE_QUEUES } }),
  { id: "delarea-23", scene: hall([]), request: deleteArea("abc"), status: 422, body: problems(badPathId("area_id", "abc")), after: untouched },
  removed("delarea-24", hall(pending(1, [1, 1], [2, 3], [3, 3]), { areas: [area(1), area(2)] }), { matches: queuesAre({ 2: [1, 2, 3] }), categories: areaOf({ 1: 2, 3: 2 }) }),
  removed("delarea-25", hall(pending(1, [1, 1], [2, 3], [3, 3])), { matches: queuesAre({ 2: [1], [EMPTY_AREA]: [2, 3] }), categories: areaOf({ 1: 2, 3: EMPTY_AREA }) }),
  removed("delarea-26", hall([queued(1, 1, 1, 1, points(1))], { round_scores: inCombat(1) }), { matches: { 1: OUT_OF_THE_QUEUES } }),
  removed("delarea-27", hall([...pending(1, [1, 3]), ...pending(2, [2, 2])]), { matches: queuesAre({ 2: [2], [EMPTY_AREA]: [1] }), categories: areaOf({ 1: null, 2: 2, 3: EMPTY_AREA }) }),
];

export const areas = [...listing, ...creating, ...editing, ...deleting];
