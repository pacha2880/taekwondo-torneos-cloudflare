import { CALLED, EMPTY_AREA, EXHIBITION, FOREIGN_AREA, hall, inCombat, OTHER_TOURNAMENT, OUT_OF_THE_QUEUES, pending, queued, queuesAre, READY, refusedTo } from "./areas.ts";
import { PRIVATE } from "./athletes.ts";
import { badPathId, below, BROKEN_JSON, EXPIRED, inBody, missing, NO_AREA, problems, tooMany } from "./errors.ts";
import { moveMatch, reorderQueue, seeQueue } from "./requests.ts";
import { athlete, automatic, bracket, type Case, category, detail, match, points, registration, round, type Row, type Scene, tournament, withdrawal } from "./scene.ts";

const startingAt = (values: Row = {}): Scene => ({ tournaments: [tournament(1, "IN_PROGRESS", { matches_start_at: "2026-11-15 13:00:00.000000", ...values }), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] });
const finishedAt = (time: string): Row => ({ ...points(1), finished_at: `2026-11-15 ${time}` });
const at = (time: string | null) => ({ estimated_start_at: time && `2026-11-15T${time}Z` });
const estimates = (id: string, matches: Row[], times: (string | null)[], more: Scene = {}): Case => ({ id, scene: hall(matches, { ...startingAt(), ...more }), request: seeQueue(), status: 200, body: times.map(at) });
const SECRET: Row = { ci: "7654321-1A", birth_date: "2013-03-07", weight_kg: 41.3, height_cm: 163 };

const seeing: Case[] = [
  {
    id: "queue-01",
    scene: hall([queued(1, 1, 1, 2, { ...READY, next_match_id: 7 }), queued(2, 2, 1, 1, { ...finishedAt("13:07:00.500000"), result_recorded_by: "table" }), match(7, 2, 0, null, null, { area_id: null, queue_position: null })], { ...startingAt(), round_scores: [round(1, 2, 1, 5, 3, 1)] }),
    request: seeQueue(), status: 200, absent: ["recorded_by"],
    body: [
      {
        id: 2, bracket_id: 2, category_id: 2, bracket_name: "Única · Cadete · Masculino · Hasta 40 kg", bracket_rounds: 3, rounds_to_win: 2, round_number: 1, slot: 2,
        athlete_red_id: 1, athlete_red_name: "Atleta 1", athlete_red_club_name: "Zorros", athlete_red_disqualified: false, athlete_blue_id: 2, athlete_blue_name: "Atleta 2", athlete_blue_club_name: "Águila", athlete_blue_disqualified: false,
        winner_id: 1, winner_name: "Atleta 1", next_match_id: null, forfeited_athlete_id: null, status: "finished", in_combat: false, phase: null, red_inspected: false, blue_inspected: false,
        round_scores: [{ id: 1, match_id: 2, round_number: 1, red_points: 5, blue_points: 3, round_winner_id: 1 }], finished_at: "2026-11-15T13:07:00.500000Z", win_method: "points",
        area_id: 1, area_name: "Área 1", area_color: "#1E88E5", queue_position: 1, estimated_start_at: null,
      },
      {
        id: 1, bracket_id: 1, category_id: 1, winner_id: null, winner_name: null, next_match_id: 7, status: "pending", in_combat: false, phase: "ready", red_inspected: true, blue_inspected: true, round_scores: [], finished_at: null, win_method: null,
        area_id: 1, area_name: "Área 1", area_color: "#1E88E5", queue_position: 2, estimated_start_at: "2026-11-15T13:07:00.500000Z",
      },
    ],
  },
  { id: "queue-02", scene: hall(pending(1, [1, 1])), request: seeQueue(EMPTY_AREA), status: 200, body: [] },
  { id: "queue-03", scene: hall([]), request: seeQueue(99), status: 404, body: NO_AREA },
  { id: "queue-04", scene: hall([], {}, "DRAFT"), request: seeQueue(), status: 404, body: NO_AREA },
  { id: "queue-05", scene: hall([], {}, "DRAFT"), request: seeQueue(1, "table"), status: 404, body: NO_AREA },
  { id: "queue-06", scene: hall([], {}, "DRAFT"), request: seeQueue(1, "chief"), status: 200, body: [] },
  { id: "queue-07", scene: hall([]), request: seeQueue(1, "expired"), status: 401, body: EXPIRED },
  {
    id: "queue-08", scene: hall(pending(1, [1, EXHIBITION]), { registrations: [registration(1, { weigh_in_status: "DISQUALIFIED" })], categories: [category(1, { rounds_to_win: 1 }), category(2), category(3)] }), request: seeQueue(), status: 200,
    body: [{ bracket_id: EXHIBITION, category_id: null, bracket_name: "Exhibición 1", bracket_rounds: 1, rounds_to_win: 2, athlete_red_disqualified: false, athlete_blue_disqualified: false }],
  },
  {
    id: "queue-09", scene: hall(pending(1, [1, 1], [2, 2], [3, 3]), { categories: [category(1, { rounds_to_win: 1 }), category(2, { rounds_to_win: 3 }), category(3)], brackets: [2, 4, 8].map((size, index) => bracket(size, { id: index + 1, category_id: index + 1 })) }),
    request: seeQueue(), status: 200, body: [{ bracket_rounds: 1, rounds_to_win: 1 }, { bracket_rounds: 2, rounds_to_win: 3 }, { bracket_rounds: 3, rounds_to_win: 2 }],
  },
  {
    id: "queue-10", scene: hall(pending(1, [1, 1]), { registrations: [registration(1, { weigh_in_status: "NO_SHOW" }), registration(2), registration(3, { athlete_id: 2, category_id: 2, weigh_in_status: "DISQUALIFIED" })] }),
    request: seeQueue(), status: 200, body: [{ athlete_red_disqualified: true, athlete_blue_disqualified: false }],
  },
  {
    id: "queue-11", scene: hall([queued(1, 1, 1, 1, { athlete_red_id: null, athlete_blue_id: null })], startingAt()), request: seeQueue(), status: 200,
    body: [{ athlete_red_id: null, athlete_red_name: null, athlete_red_club_name: null, athlete_blue_id: null, athlete_blue_name: null, athlete_blue_club_name: null, ...at("13:00:00") }],
  },
  estimates("queue-12", [queued(1, 1, 1, 1, finishedAt("13:07:00.000000")), queued(2, 1, 1, 2)], [null, null], startingAt({ matches_start_at: null })),
  estimates("queue-13", pending(1, [1, 1], [2, 1], [3, 1]), ["13:00:00", "13:07:00", "13:14:00"], startingAt({ match_duration_minutes: 7 })),
  estimates("queue-14", [queued(1, 1, 1, 1, finishedAt("13:25:00.000000")), queued(2, 1, 1, 2, finishedAt("13:12:00.000000")), queued(3, 1, 1, 3), queued(4, 1, 1, 4)], [null, null, "13:25:00", "13:35:00"]),
  estimates("queue-15", [queued(1, 1, 1, 1, finishedAt("12:40:00.000000")), queued(2, 1, 1, 2)], [null, "12:40:00"]),
  estimates("queue-16", pending(1, [1, 1], [2, 1], [3, 1]), ["13:00:00", "13:10:00", "13:20:00"], { round_scores: inCombat(1) }),
  estimates("queue-17", [queued(1, 1, 1, 1), queued(2, 1, 1, 2, finishedAt("13:12:00.000000")), queued(3, 1, 1, 3)], ["13:12:00", null, "13:22:00"]),
  estimates("queue-18", [queued(1, 1, 1, 1, automatic(1)), queued(2, 1, 1, 2)], [null, "13:00:00"]),
  estimates("queue-19", [queued(1, 1, 1, 1, finishedAt("13:12:00.000000")), queued(2, 1, 1, 2), queued(3, 2, 2, 1, finishedAt("13:50:00.000000"))], [null, "13:12:00"]),
  estimates("queue-20", [queued(1, 1, 1, 1, finishedAt("13:12:00.038000")), queued(2, 1, 1, 2), queued(3, 1, 1, 3)], [null, "13:12:00.038000", "13:22:00.038000"]),
  { id: "queue-21", scene: hall(pending(1, [1, 1], [2, 1]), startingAt({ matches_start_at: "2026-11-15 23:55:00.000000" })), request: seeQueue(), status: 200, body: [at("23:55:00"), { estimated_start_at: "2026-11-16T00:05:00Z" }] },
  { id: "queue-22", scene: hall([queued(1, 1, 1, 1, points(1))], {}, "FINISHED"), request: seeQueue(), status: 200, body: [{ id: 1, status: "finished" }] },
  { id: "queue-23", scene: hall([]), request: seeQueue("abc"), status: 422, body: problems(badPathId("area_id", "abc")) },
  { id: "queue-24", scene: hall(pending(1, [1, 1]), { athletes: [{ ...athlete(1, 1), ...SECRET }, athlete(2, 2)] }), request: seeQueue(), status: 200, body: [{ athlete_red_name: "Atleta 1" }], absent: PRIVATE },
  {
    id: "queue-25", scene: hall(pending(1, [1, 1]), { round_scores: [round(1, 1, 2, 2, 4, 2), round(2, 1, 1, 5, 3, 1)].reverse() }), request: seeQueue(), status: 200,
    body: [{ in_combat: true, phase: "pending", status: "pending", round_scores: [{ round_number: 1, round_winner_id: 1 }, { round_number: 2, round_winner_id: 2 }] }],
  },
  { id: "queue-26", scene: hall([queued(5, 1, 1, 1), queued(3, 1, 1, 1)]), request: seeQueue(), status: 200, body: [{ id: 3 }, { id: 5 }] },
  estimates("queue-27", pending(1, [1, 1], [2, 1]), ["13:00:00.038250", "13:10:00.038250"], startingAt({ matches_start_at: "2026-11-15 13:00:00.038250" })),
  estimates("queue-28", [queued(1, 1, 1, 1, finishedAt("13:12:00.000000")), queued(2, 1, 1, 2, { ...withdrawal(1, 2), finished_at: "2026-11-15 13:21:00.000000" }), queued(3, 1, 1, 3)], [null, null, "13:21:00"]),
];

const NOT_IN_PROGRESS = detail("La cola solo se mueve y se reordena con el torneo en curso");
const NOT_THE_PENDING_ONES = detail("`match_ids` tiene que ser exactamente los combates pendientes del área, sin rounds");
const three = pending(1, [1, 1], [2, 1], [3, 1]);
const mixed = [queued(1, 1, 1, 1, points(1)), queued(2, 1, 1, 2), queued(3, 1, 1, 3), queued(4, 1, 1, 4), queued(5, 1, 1, 5), queued(6, 2, 2, 1)];
const mixedHall = hall(mixed, { round_scores: inCombat(1, 3) });
const reordered = (id: string, scene: Scene, match_ids: unknown[], shown: number[], matches: Record<number, Row> = queuesAre({ 1: shown }), who = "admin"): Case => ({
  id, scene, request: reorderQueue({ match_ids }, who), status: 200, body: shown.map((match_id) => ({ id: match_id })), after: { matches },
});
const notReordered = (id: string, scene: Scene, body: unknown, status: number, answer: object, shown: number[] = [], areaId = 1): Case => ({ id, scene, request: reorderQueue(body, "admin", areaId), status, body: answer, after: { matches: queuesAre({ 1: shown }) } });
const notThePendingOnes = (id: string, match_ids: number[]) => notReordered(id, mixedHall, { match_ids }, 422, NOT_THE_PENDING_ONES, [1, 2, 3, 4, 5]);

const reordering: Case[] = [
  reordered("reorder-01", hall(three), [3, 2, 1], [3, 2, 1]),
  reordered("reorder-02", hall(three), [1, 2, 3], [1, 2, 3]),
  reordered("reorder-03", mixedHall, [5, 2, 4], [1, 5, 3, 2, 4]),
  notThePendingOnes("reorder-04", [5, 2]),
  notThePendingOnes("reorder-05", [5, 2, 4, 6]),
  notThePendingOnes("reorder-06", [5, 2, 4, 1]),
  notThePendingOnes("reorder-07", [5, 2, 4, 3]),
  notThePendingOnes("reorder-08", [5, 2, 4, 99]),
  notReordered("reorder-09", hall(three), { match_ids: [3, 2, 1, 3] }, 422, problems(inBody("value_error", "match_ids", "Un combate no puede repetirse en la cola", [3, 2, 1, 3], { error: {} })), [1, 2, 3]),
  notThePendingOnes("reorder-10", []),
  reordered("reorder-11", hall([queued(1, 1, 1, 1, points(1))]), [], [1]),
  notReordered("reorder-12", hall([], {}, "DRAFT"), { match_ids: [] }, 409, NOT_IN_PROGRESS),
  notReordered("reorder-13", hall([], {}, "REGISTRATION_OPEN"), { match_ids: [] }, 409, NOT_IN_PROGRESS),
  notReordered("reorder-14", hall(three, {}, "FINISHED"), { match_ids: [99] }, 409, NOT_IN_PROGRESS, [1, 2, 3]),
  notReordered("reorder-15", hall(three), { match_ids: [3, 2, 1] }, 404, NO_AREA, [1, 2, 3], 99),
  notReordered("reorder-16", hall(three), {}, 422, problems(missing("match_ids", {})), [1, 2, 3]),
  notReordered("reorder-17", hall(three), { match_ids: null }, 422, problems(inBody("list_type", "match_ids", "Tiene que ser una lista", null)), [1, 2, 3]),
  notReordered("reorder-18", hall(three), { match_ids: Array(1001).fill(1) }, 422, problems(tooMany("match_ids", 1000, Array(1001).fill(1))), [1, 2, 3]),
  notReordered("reorder-19", hall(three), { match_ids: [0, 2, "x", 2] }, 422, problems(below(["match_ids", 0], 1, 0), inBody("int_parsing", ["match_ids", 2], "Tiene que ser un número entero", "x")), [1, 2, 3]),
  reordered("reorder-20", hall([queued(1, 1, 1, 2), queued(2, 1, 1, 5), queued(3, 1, 1, 9)]), [3, 1, 2], [3, 1, 2], { 3: { queue_position: 2 }, 1: { queue_position: 5 }, 2: { queue_position: 9 } }),
  reordered("reorder-21", hall([queued(1, 1, 1, 1, CALLED), queued(2, 1, 1, 2)]), [2, 1], [2, 1], { 1: { ...CALLED, queue_position: 2 }, 2: { phase: "PENDING", queue_position: 1 } }),
  refusedTo("reorder-22", hall(three), reorderQueue({ match_ids: [3, 2, 1] }, "table"), { matches: queuesAre({ 1: [1, 2, 3] }) }),
  refusedTo("reorder-23", hall(three), reorderQueue({ match_ids: [3, 2, 1] }, null), { matches: queuesAre({ 1: [1, 2, 3] }) }),
  reordered("reorder-24", hall(three), [3, 2, 1], [3, 2, 1], undefined, "chief"),
  { id: "reorder-25", scene: hall(three), request: reorderQueue("{", null), status: 422, body: BROKEN_JSON },
  reordered("reorder-26", hall(three), ["3", " 1 ", "2"], [3, 1, 2]),
  { ...reordered("reorder-27", hall(three, startingAt()), [2, 3, 1], [2, 3, 1]), body: [{ id: 2, ...at("13:00:00") }, { id: 3, ...at("13:10:00") }, { id: 1, ...at("13:20:00") }] },
  notThePendingOnes("reorder-28", [5, 2, 6]),
];

const NO_SUCH_AREA = detail("El área no existe en este torneo");
const NOT_MOVABLE = detail("Solo se puede mover un combate pendiente de la cola, sin rounds cargados");
const twoQueues = [...three, ...pending(2, [4, 2], [5, 2])];
const moved = (id: string, scene: Scene, area_id: number, position: number, matches: Record<number, Row>, who = "admin"): Case => ({
  id, scene, request: moveMatch({ area_id }, who), status: 200, body: { id: 1, area_id, queue_position: position }, after: { matches: { 1: { area_id, queue_position: position }, ...matches } },
});
const notMoved = (id: string, scene: Scene, body: unknown, status: number, answer: object, matchId = 1, stays: Row = { area_id: 1, queue_position: 1 }): Case => ({ id, scene, request: moveMatch(body, "admin", matchId), status, body: answer, after: { matches: { 1: stays } } });

const moving: Case[] = [
  {
    ...moved("move-01", hall(twoQueues), 2, 3, queuesAre({ 1: [2, 3], 2: [4, 5, 1] })), absent: ["recorded_by", "estimated_start_at", "bracket"],
    body: {
      id: 1, round_number: 1, slot: 1, athlete_red_id: 1, athlete_red_name: "Atleta 1", athlete_red_disqualified: false, athlete_blue_id: 2, athlete_blue_name: "Atleta 2", athlete_blue_disqualified: false,
      winner_id: null, winner_name: null, next_match_id: null, forfeited_athlete_id: null, status: "pending", round_scores: [], in_combat: false, area_id: 2, queue_position: 3, phase: "pending", red_inspected: false, blue_inspected: false, finished_at: null, win_method: null,
    },
  },
  moved("move-02", hall(twoQueues), 1, 3, queuesAre({ 1: [2, 3, 1], 2: [4, 5] })),
  { ...moved("move-03", hall(twoQueues), 1, 3, queuesAre({ 1: [1, 2, 3], 2: [4, 5] })), request: moveMatch({ area_id: 1 }, "admin", 3), body: { id: 3, area_id: 1, queue_position: 3 } },
  moved("move-04", hall(twoQueues), EMPTY_AREA, 1, queuesAre({ 1: [2, 3] })),
  { ...moved("move-05", hall([queued(1, 1, 1, 1, READY)]), 2, 1, { 1: { ...READY, area_id: 2, queue_position: 1 } }), body: { phase: "ready", red_inspected: true, blue_inspected: true, area_id: 2 } },
  notMoved("move-06", hall(twoQueues, { round_scores: inCombat(1) }), { area_id: 2 }, 409, NOT_MOVABLE),
  notMoved("move-07", hall([queued(1, 1, 1, 1, points(1))]), { area_id: 2 }, 409, NOT_MOVABLE),
  notMoved("move-08", hall([queued(1, 1, null, null, { status: "BYE", winner_id: 1, athlete_blue_id: null })]), { area_id: 2 }, 409, NOT_MOVABLE, 1, OUT_OF_THE_QUEUES),
  notMoved("move-09", hall(three, {}, "DRAFT"), { area_id: 2 }, 409, NOT_IN_PROGRESS),
  notMoved("move-10", hall(three, {}, "FINISHED"), { area_id: 99 }, 409, NOT_IN_PROGRESS),
  notMoved("move-11", hall(three), { area_id: 99 }, 422, NO_SUCH_AREA),
  notMoved("move-12", hall(three), { area_id: FOREIGN_AREA }, 422, NO_SUCH_AREA),
  notMoved("move-13", hall(three, { round_scores: inCombat(1) }), { area_id: 99 }, 422, NO_SUCH_AREA),
  notMoved("move-14", hall(three), { area_id: 99 }, 404, detail("Combate no encontrado"), 99),
  moved("move-15", hall([queued(1, 1, 1, 1, { athlete_red_id: null, athlete_blue_id: null })]), 2, 1, {}),
  moved("move-16", hall(pending(1, [1, EXHIBITION])), 2, 1, {}),
  moved("move-17", hall([queued(1, 1, 1, 2), queued(2, 1, 1, 5), queued(3, 1, 1, 9), queued(4, 2, 2, 3), queued(5, 2, 2, 7)]), 2, 8, { ...queuesAre({ 1: [2, 3] }), 4: { queue_position: 3 }, 5: { queue_position: 7 } }),
  { ...moved("move-18", hall(three), 2, 1, {}), after: { categories: { 1: { area_id: 1 } }, matches: queuesAre({ 1: [2, 3], 2: [1] }) } },
  notMoved("move-19", hall(three), {}, 422, problems(missing("area_id", {}))),
  notMoved("move-20", hall(three), { area_id: 0 }, 422, problems(below("area_id", 1, 0))),
  refusedTo("move-21", hall(three), moveMatch({ area_id: 2 }, "table"), { matches: queuesAre({ 1: [1, 2, 3] }) }),
  refusedTo("move-22", hall(three), moveMatch({ area_id: 2 }, null), { matches: queuesAre({ 1: [1, 2, 3] }) }),
  moved("move-23", hall(three), 2, 1, queuesAre({ 1: [2, 3] }), "chief"),
  { id: "move-24", scene: hall(three), request: moveMatch("{", null), status: 422, body: BROKEN_JSON },
  moved("move-25", hall([queued(1, 1, 1, 1), queued(2, 1, 1, 2, points(1)), queued(3, 1, 1, 3), queued(4, 1, 1, 4)], { round_scores: inCombat(2, 3) }), 2, 1, queuesAre({ 1: [2, 3, 4] })),
  notMoved("move-26", hall([queued(1, 1, null, null)]), { area_id: 2 }, 409, NOT_MOVABLE, 1, OUT_OF_THE_QUEUES),
];

export const queues = [...seeing, ...reordering, ...moving];
