import { area, CALLED, EMPTY_AREA, EXHIBITION, FOREIGN_AREA, FOREIGN_CATEGORY, hall, inCombat, OTHER_TOURNAMENT, pending, queued, READY } from "./areas.ts";
import { PRIVATE } from "./athletes.ts";
import { SECRET_ATHLETE } from "./calls.ts";
import { badPathId, CHALLENGE, EXPIRED, NO_TOURNAMENT, problems } from "./errors.ts";
import { assignArea, callMatch, createArea, createClub, deleteArea, editArea, editAthlete, editClub, editTournament, inspectMatch, moveMatch, openRegistration, reorderQueue, seeLive, undoCall, watchLive } from "./requests.ts";
import { athlete, automatic, bracket, type Case, category, forfeit, LAST_ETAG, type LiveMessage, loadRound, match, points, registration, round, type Row, type Scene, start, tournament, undo, type WatchedMoment } from "./scene.ts";

const NINE = "2026-11-15 13:00:00.000000";
const AT_THE_DEADLINE = "2026-11-15T15:00:00.000Z";
const startingAtNine = (values: Row = {}): Scene => ({ tournaments: [tournament(1, "IN_PROGRESS", { matches_start_at: NINE, ...values }), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] });
const at = (time: string) => ({ estimated_start_at: `2026-11-15T${time}Z` });
const ids = (...matchIds: number[]) => matchIds.map((id) => ({ id }));
const shownArea = (id: number, next_matches: object[] = [], current_match: object | null = null) => ({ id, current_match, next_matches });
const board = (first: object, second: object = shownArea(2), third: object = shownArea(EMPTY_AREA)) => ({ tournament_id: 1, areas: [first, second, third] });
const shown = (id: string, scene: Scene, body: object, more: Partial<Case> = {}): Case => ({ id, scene, request: seeLive(), status: 200, body, ...more });
const UNCHANGED_HEADERS = { ETag: LAST_ETAG, "Cache-Control": "no-cache" };
const askingAgain = (ifNoneMatch: string, who: string | null = null) => ({ ...seeLive(1, who), ifNoneMatch });
const oneQueue = () => hall(pending(1, [1, 1], [2, 1]));
const unchanged = (id: string, before: Case["before"], ifNoneMatch = LAST_ETAG, scene = oneQueue()): Case => ({ id, scene, before, request: askingAgain(ifNoneMatch), status: 304, body: null, headers: UNCHANGED_HEADERS });
const FULL_NAME = "Única · Cadete · Masculino · Hasta 40 kg";

const photo: Case[] = [
  shown(
    "live-01",
    hall([queued(1, 1, 1, 3, { ...READY, next_match_id: 7 }), queued(2, 2, 1, 2, CALLED), queued(3, 3, 1, 1, { ...points(1), finished_at: "2026-11-15 13:07:00.500000" }), match(7, 2, 0, null, null, { area_id: 2, queue_position: 1 })], { ...startingAtNine(), round_scores: [round(1, 2, 1, 5, 3, 1)] }),
    {
      tournament_id: 1, tournament_name: "Copa 1", status: "in_progress",
      areas: [
        {
          id: 1, name: "Área 1", color: "#1E88E5",
          current_match: {
            id: 2, bracket_id: 2, category_id: 2, bracket_name: FULL_NAME, bracket_rounds: 3, rounds_to_win: 2, round_number: 1, slot: 2,
            athlete_red_id: 1, athlete_red_name: "Atleta 1", athlete_red_club_name: "Zorros", athlete_red_disqualified: false, athlete_blue_id: 2, athlete_blue_name: "Atleta 2", athlete_blue_club_name: "Águila", athlete_blue_disqualified: false,
            winner_id: null, winner_name: null, next_match_id: null, forfeited_athlete_id: null, status: "pending", in_combat: true, phase: "called", red_inspected: true, blue_inspected: false,
            round_scores: [{ id: 1, match_id: 2, round_number: 1, red_points: 5, blue_points: 3, round_winner_id: 1 }], finished_at: null, win_method: null,
            area_id: 1, area_name: "Área 1", area_color: "#1E88E5", queue_position: 2, ...at("13:07:00.500000"),
          },
          next_matches: [{ id: 1, bracket_id: 1, category_id: 1, next_match_id: 7, in_combat: false, phase: "ready", red_inspected: true, blue_inspected: true, round_scores: [], area_id: 1, queue_position: 3, ...at("13:17:00.500000") }],
        },
        {
          id: 2, name: "Área 2", color: "#1E88E5", current_match: null,
          next_matches: [{ id: 7, athlete_red_id: null, athlete_red_name: null, athlete_red_club_name: null, athlete_blue_id: null, athlete_blue_name: null, athlete_blue_club_name: null, phase: "pending", ...at("13:00:00") }],
        },
        { id: EMPTY_AREA, name: "Área 3", color: "#1E88E5", current_match: null, next_matches: [] },
      ],
    },
    { absent: ["recorded_by"], headers: { "Cache-Control": "no-cache", "Content-Type": "application/json" } },
  ),
  shown("live-02", hall(pending(1, [1, 1], [2, 1], [3, 1], [4, 1]), { round_scores: inCombat(2, 4) }), board(shownArea(1, [{ id: 1, in_combat: false }, { id: 3, in_combat: false }, { id: 4, in_combat: true }], { id: 2, in_combat: true }))),
  shown("live-03", hall([queued(1, 1, 1, 9), queued(2, 1, 1, 2), queued(4, 1, 1, 5), queued(3, 1, 1, 5)]), board(shownArea(1, ids(2, 3, 4, 1)))),
  shown("live-04", hall([queued(1, 1, 1, 1, points(1)), queued(2, 1, 1, 2, { ...automatic(1) }), queued(3, 1, 1, 3, { status: "NO_CONTEST" }), queued(4, 1, 1, 4), queued(5, 1, null, null)], { round_scores: inCombat(1) }), board(shownArea(1, ids(4)))),
  shown("live-05", hall([], { areas: [area(FOREIGN_AREA, { tournament_id: OTHER_TOURNAMENT })], categories: [], brackets: [] }), { tournament_id: 1, status: "in_progress", areas: [] }),
  shown("live-06", hall([], { areas: [area(1, { name: "Tatami B" }), area(2, { name: "Tatami A", color: "#43a047" })], categories: [], brackets: [] }), { areas: [{ id: 1, name: "Tatami B" }, { id: 2, name: "Tatami A", color: "#43a047" }] }),
  shown("live-07", hall([], { tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline: "2026-11-15 14:00:00.001000" }), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] }), { ...board(shownArea(1)), status: "registration_open" }),
  shown("live-08", hall([], { tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline: "2026-11-15 14:00:00.000000" }), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] }), { status: "weigh_in" }),
  shown("live-09", hall([], { tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline: "2026-11-15 15:00:00.000000" }), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] }), { status: "weigh_in" }, { before: [seeLive()], request: { ...askingAgain(LAST_ETAG), at: AT_THE_DEADLINE } }),
  shown("live-10", hall([queued(1, 1, 1, 1, points(1))], {}, "FINISHED"), { ...board(shownArea(1)), status: "finished" }),
  shown("live-11", hall(pending(1, [1, EXHIBITION]), { registrations: [registration(1, { weigh_in_status: "DISQUALIFIED" })] }), board(shownArea(1, [{ id: 1, category_id: null, bracket_name: "Exhibición 1", bracket_rounds: 1, rounds_to_win: 2, athlete_red_disqualified: false }]))),
  shown("live-12", hall([queued(1, 1, 1, 1), queued(9, FOREIGN_CATEGORY, FOREIGN_AREA, 1)], { brackets: [bracket(8), bracket(2, { id: FOREIGN_CATEGORY, category_id: FOREIGN_CATEGORY, tournament_id: OTHER_TOURNAMENT })] }), { tournament_id: 2, tournament_name: "Copa 2", areas: [shownArea(FOREIGN_AREA, ids(9))] }, { request: seeLive(OTHER_TOURNAMENT), before: [seeLive()] }),
  shown("live-13", hall(pending(1, [1, 1], [2, 1]), startingAtNine({ match_duration_minutes: 7 })), board(shownArea(1, [{ id: 1, ...at("13:00:00") }, { id: 2, ...at("13:07:00") }]))),
  shown("live-14", hall(pending(1, [1, 1])), board(shownArea(1, [{ id: 1, estimated_start_at: null }]))),
  shown("live-15", hall(pending(1, [1, 1]), { registrations: [registration(1, { weigh_in_status: "NO_SHOW" }), registration(2), registration(3, { athlete_id: 2, category_id: 2, weigh_in_status: "DISQUALIFIED" })] }), board(shownArea(1, [{ athlete_red_disqualified: true, athlete_blue_disqualified: false }]))),
  shown("live-16", hall(pending(1, [1, 1]), { athletes: [SECRET_ATHLETE, athlete(2, 2)] }), board(shownArea(1, [{ athlete_red_name: "Atleta 1" }])), { absent: PRIVATE }),
  shown("live-17", oneQueue(), board(shownArea(1, ids(2), { id: 1, round_scores: [{ round_number: 1, red_points: 5 }] })), { before: [seeLive(), loadRound(1, 1, 5, 3)] }),
  shown("live-18", oneQueue(), board(shownArea(1, ids(1), { id: 2 })), { before: [seeLive(), loadRound(2, 1, 5, 3)], request: askingAgain(LAST_ETAG) }),
  unchanged("live-19", [seeLive()]),
  unchanged("live-20", [seeLive(), createClub({ name: "Halcones" })]),
  unchanged("live-21", [seeLive(), callMatch(1), undoCall(1)]),
  unchanged("live-22", [seeLive()], `"otra", W/${LAST_ETAG}`),
  shown("live-23", oneQueue(), board(shownArea(1, ids(1, 2))), { before: [seeLive()], request: askingAgain('"otra"'), headers: UNCHANGED_HEADERS }),
  shown("live-24", oneQueue(), board(shownArea(1, ids(1, 2))), { before: [seeLive()], request: askingAgain("*") }),
  { id: "live-25", scene: oneQueue(), request: seeLive(99), status: 404, body: NO_TOURNAMENT },
  { id: "live-26", scene: hall([], {}, "DRAFT"), request: askingAgain(LAST_ETAG), before: [seeLive(1, "chief")], status: 404, body: NO_TOURNAMENT },
  { id: "live-27", scene: hall([], {}, "DRAFT"), request: seeLive(1, "table"), status: 404, body: NO_TOURNAMENT },
  shown("live-28", hall([], {}, "DRAFT"), { status: "draft" }, { request: seeLive(1, "chief") }),
  { id: "live-29", scene: oneQueue(), request: seeLive(1, "expired"), status: 401, body: EXPIRED, headers: CHALLENGE },
  { id: "live-30", scene: oneQueue(), request: seeLive("abc"), status: 422, body: problems(badPathId("tournament_id", "abc")) },
  shown("live-31", oneQueue(), { tournament_name: "Copa Nueva" }, { before: [seeLive(), editTournament({ name: "Copa Nueva" })] }),
  shown("live-32", hall([], { tournaments: [tournament(1, "DRAFT", { date: "2026-12-01", registration_deadline: "2026-11-20 00:00:00.000000" }), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] }), { status: "registration_open" }, { before: [seeLive(1, "admin"), openRegistration()] }),
  shown("live-33", hall([queued(1, 1, 1, 1), queued(2, 2, 2, 1, { athlete_red_id: 3 })], { athletes: [athlete(1, 1), athlete(2, 2), athlete(3, 3)] }), board(shownArea(1, [{ id: 1, phase: "called" }]), shownArea(2, [{ id: 2, athlete_red_name: "Nombre nuevo" }])), { before: [seeLive(), editAthlete({ name: "Nombre nuevo" }, { id: 3 }), callMatch(1)] }),
];

const RETRY = "retry: 3000";
const PING = ": ping";
const snapshot = (data: object): LiveMessage => ({ event: "snapshot", data });
const areaChanged = (id: number, next_matches: object[] = [], current_match: object | null = null): LiveMessage => ({ event: "area", data: shownArea(id, next_matches, current_match) });
const onOpening = (data: object): WatchedMoment => ({ receives: [RETRY, snapshot(data)] });
const watched = (id: string, scene: Scene, opening: object, ...moments: WatchedMoment[]): Case => ({ id, scene, request: watchLive(), status: 200, watched: [onOpening(opening), ...moments] });
const after = (request: Case["request"], ...receives: LiveMessage[]): WatchedMoment => ({ after: request, receives });
const wait = (seconds: number, ...receives: string[]): WatchedMoment => ({ seconds, receives });
const twoQueues = (more: Scene = {}) => hall([...pending(1, [1, 1], [2, 1]), ...pending(2, [3, 2], [4, 2])], more);
const TWO_QUEUES = board(shownArea(1, ids(1, 2)), shownArea(2, ids(3, 4)));
const notOpened = (id: string, scene: Scene, request: Case["request"], status: number, body: object): Case => ({ id, scene, request, status, body });
const NOTHING_VISIBLE = createClub({ name: "Halcones" });

const stream: Case[] = [
  {
    ...watched("stream-01", hall(pending(1, [1, 1], [2, 1]), { ...startingAtNine(), round_scores: inCombat(1) }), {
      tournament_id: 1, tournament_name: "Copa 1", status: "in_progress",
      areas: [
        { id: 1, name: "Área 1", color: "#1E88E5", current_match: { id: 1, bracket_name: FULL_NAME, athlete_red_club_name: "Zorros", in_combat: true, round_scores: [{ red_points: 5 }], ...at("13:00:00") }, next_matches: [{ id: 2, ...at("13:10:00") }] },
        shownArea(2), shownArea(EMPTY_AREA),
      ],
    }),
    absent: ["recorded_by"], headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", "X-Accel-Buffering": "no" },
  },
  watched("stream-02", twoQueues(), TWO_QUEUES, after(loadRound(1, 1, 5, 3), { event: "area", data: { id: 1, name: "Área 1", color: "#1E88E5", current_match: { id: 1, in_combat: true, round_scores: [{ round_number: 1, red_points: 5, blue_points: 3 }] }, next_matches: ids(2) } })),
  watched(
    "stream-03",
    hall([queued(1, 1, 2, 1, { next_match_id: 7, slot: 0 }), queued(2, 1, 1, 1, { next_match_id: 7, slot: 1 }), match(7, 2, 0, null, null, { area_id: 1, queue_position: 2 })], { categories: [category(1, { rounds_to_win: 1 }), category(2), category(3)] }),
    board(shownArea(1, [{ id: 2 }, { id: 7, athlete_red_id: null }]), shownArea(2, ids(1))),
    after(loadRound(1, 1, 5, 3), areaChanged(1, [{ id: 2 }, { id: 7, athlete_red_id: 1, athlete_red_name: "Atleta 1", athlete_blue_id: null }]), areaChanged(2)),
  ),
  watched("stream-04", twoQueues(), TWO_QUEUES, after(callMatch(3), areaChanged(2, [{ id: 3, phase: "called" }, { id: 4 }])), after(inspectMatch({ red_inspected: true, blue_inspected: true }, "inspector", 3), areaChanged(2, [{ id: 3, phase: "ready", red_inspected: true, blue_inspected: true }, { id: 4 }])), after(undoCall(3), areaChanged(2, [{ id: 3, phase: "pending", red_inspected: false }, { id: 4 }]))),
  watched("stream-05", twoQueues(), TWO_QUEUES, after(forfeit(1, 1), areaChanged(1, ids(2))), after(undo(1), areaChanged(1, ids(1, 2)))),
  watched("stream-06", twoQueues(), TWO_QUEUES, after(NOTHING_VISIBLE), after(seeLive()), after(callMatch(1), areaChanged(1, [{ id: 1, phase: "called" }, { id: 2 }]))),
  watched("stream-07", hall([queued(1, 1, 1, 1), queued(9, FOREIGN_CATEGORY, FOREIGN_AREA, 1)], { brackets: [bracket(8), bracket(2, { id: FOREIGN_CATEGORY, category_id: FOREIGN_CATEGORY, tournament_id: OTHER_TOURNAMENT })] }), board(shownArea(1, ids(1))), after(callMatch(9)), after(editTournament({ name: "Copa Nueva" }, "admin", OTHER_TOURNAMENT))),
  watched("stream-08", twoQueues(), TWO_QUEUES, after(editArea({ name: "Tatami norte" }), snapshot({ ...TWO_QUEUES, tournament_name: "Copa 1", areas: [{ id: 1, name: "Tatami norte", next_matches: [{ id: 1, area_name: "Tatami norte" }, { id: 2 }] }, shownArea(2, ids(3, 4)), shownArea(EMPTY_AREA)] })), after(editArea({ color: "#000000" }, "admin", EMPTY_AREA), snapshot({ areas: [{ id: 1 }, { id: 2 }, { id: EMPTY_AREA, color: "#000000" }] }))),
  watched("stream-09", twoQueues(), TWO_QUEUES, after(createArea({ name: "Tatami C", color: "#E53935" }), snapshot({ areas: [{ id: 1 }, { id: 2 }, { id: EMPTY_AREA }, { id: 5, name: "Tatami C", current_match: null, next_matches: [] }] })), after(deleteArea(), snapshot({ areas: [shownArea(2, ids(3, 4)), shownArea(EMPTY_AREA, ids(1, 2)), shownArea(5)] }))),
  watched("stream-10", twoQueues(), TWO_QUEUES, after(editTournament({ name: "Copa Nueva" }), snapshot({ tournament_name: "Copa Nueva", areas: [shownArea(1, ids(1, 2)), shownArea(2, ids(3, 4)), shownArea(EMPTY_AREA)] })), after(editTournament({ location: "Oruro" }))),
  watched("stream-11", hall([], { registrations: [registration(1), registration(2)], brackets: [], tournaments: [tournament(1, "REGISTRATION_OPEN"), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] }), { ...board(shownArea(1)), status: "weigh_in" }, after(start(), snapshot({ status: "in_progress", areas: [{ id: 1, current_match: null, next_matches: [{ queue_position: 1, status: "pending" }] }, shownArea(2), shownArea(EMPTY_AREA)] }))),
  watched("stream-12", twoQueues(), TWO_QUEUES, after(moveMatch({ area_id: 2 }), areaChanged(1, [{ id: 2, queue_position: 1 }]), areaChanged(2, [{ id: 3 }, { id: 4 }, { id: 1, area_id: 2, area_name: "Área 2", queue_position: 3 }]))),
  watched("stream-13", twoQueues(), TWO_QUEUES, after(reorderQueue({ match_ids: [2, 1] }), areaChanged(1, ids(2, 1))), after(assignArea({ area_id: EMPTY_AREA, category_ids: [2] }), areaChanged(2), areaChanged(EMPTY_AREA, ids(3, 4)))),
  watched("stream-14", twoQueues({ athletes: [athlete(1, 1), athlete(2, 2), athlete(3, 3)], matches: [queued(1, 1, 1, 1), queued(3, 2, 2, 1, { athlete_red_id: 3 })] }), board(shownArea(1, ids(1)), shownArea(2, ids(3))), after(editAthlete({ name: "Nombre nuevo" }), areaChanged(1, [{ id: 1, athlete_red_name: "Nombre nuevo" }])), after(editClub({ name: "Club nuevo" }, "admin", 3), areaChanged(2, [{ id: 3, athlete_red_club_name: "Club nuevo" }]))),
  watched("stream-15", hall(pending(1, [1, 1], [2, 1], [3, 1]), { ...startingAtNine(), categories: [category(1, { rounds_to_win: 1 }), category(2), category(3)] }), board(shownArea(1, [at("13:00:00"), at("13:10:00"), at("13:20:00")])), after(loadRound(1, 1, 5, 3), areaChanged(1, [{ id: 2, ...at("14:00:00") }, { id: 3, ...at("14:10:00") }]))),
  watched("stream-16", hall(pending(1, [1, 1]), { categories: [category(1, { rounds_to_win: 1 }), category(2), category(3)] }), board(shownArea(1, ids(1))), after(loadRound(1, 1, 5, 3), areaChanged(1))),
  watched("stream-17", oneQueue(), board(shownArea(1, ids(1, 2))), wait(14), wait(1, PING), wait(14), wait(1, PING)),
  watched("stream-18", oneQueue(), board(shownArea(1, ids(1, 2))), wait(10), after(callMatch(1), areaChanged(1, ids(1, 2))), wait(14), wait(1, PING)),
  watched("stream-19", oneQueue(), board(shownArea(1, ids(1, 2))), wait(10), after(NOTHING_VISIBLE), wait(4), wait(1, PING)),
  watched("stream-20", oneQueue(), board(shownArea(1, ids(1, 2))), wait(1799, ...Array<string>(119).fill(PING)), { seconds: 1, receives: [], closes: true }),
  { ...watched("stream-21", oneQueue(), board(shownArea(1, ids(2), { id: 1 }))), before: [seeLive(), loadRound(1, 1, 5, 3)] },
  { ...watched("stream-22", hall([], {}, "DRAFT"), { ...board(shownArea(1)), status: "draft" }), request: watchLive(1, "chief") },
  notOpened("stream-23", hall([], {}, "DRAFT"), watchLive(), 404, NO_TOURNAMENT),
  notOpened("stream-24", hall([], {}, "DRAFT"), watchLive(1, "table"), 404, NO_TOURNAMENT),
  notOpened("stream-25", oneQueue(), watchLive(99), 404, NO_TOURNAMENT),
  { ...notOpened("stream-26", oneQueue(), watchLive(1, "expired"), 401, EXPIRED), headers: CHALLENGE },
  notOpened("stream-27", oneQueue(), watchLive("abc"), 422, problems(badPathId("tournament_id", "abc"))),
  { ...watched("stream-28", hall(pending(1, [1, 1]), { athletes: [SECRET_ATHLETE, athlete(2, 2)] }), board(shownArea(1, ids(1))), after(callMatch(1), areaChanged(1, [{ id: 1, athlete_red_name: "Atleta 1" }]))), absent: PRIVATE },
  watched("stream-29", hall(pending(1, [1, 1], [2, 1]), { round_scores: inCombat(1, 2) }), board(shownArea(1, ids(2), { id: 1 })), after(forfeit(1, 1), areaChanged(1, [], { id: 2 }))),
  watched("stream-30", oneQueue(), board(shownArea(1, ids(1, 2))), wait(1799, ...Array<string>(119).fill(PING)), after(callMatch(1), areaChanged(1, ids(1, 2))), { seconds: 1, receives: [], closes: true }),
  {
    ...watched("stream-31", hall([queued(1, 1, 1, 1), queued(9, FOREIGN_CATEGORY, FOREIGN_AREA, 1)], { brackets: [bracket(8), bracket(2, { id: FOREIGN_CATEGORY, category_id: FOREIGN_CATEGORY, tournament_id: OTHER_TOURNAMENT })] }), { tournament_id: 2, areas: [shownArea(FOREIGN_AREA, ids(9))] }, after(callMatch(1)), after(callMatch(9), areaChanged(FOREIGN_AREA, [{ id: 9, phase: "called" }]))),
    request: watchLive(OTHER_TOURNAMENT),
  },
  watched(
    "stream-32", hall([], { tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline: "2026-11-15 15:00:00.000000" }), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] }), { status: "registration_open" },
    after({ ...seeLive(), at: AT_THE_DEADLINE }), after({ ...NOTHING_VISIBLE, at: AT_THE_DEADLINE }, snapshot({ status: "weigh_in" })),
  ),
];

export const live = [...photo, ...stream];
