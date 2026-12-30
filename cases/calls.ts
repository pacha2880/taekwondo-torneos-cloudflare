import { CALLED, EXHIBITION, hall, inCombat, pending, queued, READY, refusedTo } from "./areas.ts";
import { PRIVATE } from "./athletes.ts";
import { badPathId, BROKEN_JSON, inBody, problems } from "./errors.ts";
import { callMatch, inspectMatch, seeMatch, undoCall } from "./requests.ts";
import { athlete, automatic, type Case, detail, match, points, registration, round, type Row, type Scene, withdrawal } from "./scene.ts";

export const NO_MATCH = detail("Combate no encontrado");
export const SECRET_ATHLETE: Row = { ...athlete(1, 1), ci: "7654321-1A", birth_date: "2013-03-07", weight_kg: 41.3, height_cm: 163 };
const FRESH: Row = { phase: "PENDING", red_inspected: 0, blue_inspected: 0 };
const WAITING = { status: "pending", in_combat: false, winner_id: null, winner_name: null, forfeited_athlete_id: null, round_scores: [], finished_at: null, win_method: null };
const TWO_FIGHTERS = {
  athlete_red_id: 1, athlete_red_name: "Atleta 1", athlete_red_disqualified: false, athlete_blue_id: 2, athlete_blue_name: "Atleta 2", athlete_blue_disqualified: false,
};

const seeing: Case[] = [
  {
    id: "seematch-01",
    scene: hall([queued(7, 1, 2, 3, { ...withdrawal(2, 1), status: "FINISHED", finished_at: "2026-11-15 13:07:00.500000", phase: "READY", red_inspected: 1, blue_inspected: 1, next_match_id: 8 }), match(8, 2, 0, null, 2, { area_id: null, queue_position: null })], { round_scores: [round(5, 7, 2, 1, 4, 2), round(6, 7, 1, 5, 3, 1)] }),
    request: seeMatch(7), status: 200, absent: ["recorded_by", "estimated_start_at", "bracket"],
    body: {
      id: 7, round_number: 1, slot: 7, ...TWO_FIGHTERS, winner_id: 2, winner_name: "Atleta 2", next_match_id: 8, forfeited_athlete_id: 1, status: "finished",
      round_scores: [{ id: 6, match_id: 7, round_number: 1, red_points: 5, blue_points: 3, round_winner_id: 1 }, { id: 5, match_id: 7, round_number: 2, red_points: 1, blue_points: 4, round_winner_id: 2 }],
      in_combat: false, area_id: 2, queue_position: 3, phase: null, red_inspected: true, blue_inspected: true, finished_at: "2026-11-15T13:07:00.500000Z", win_method: "withdrawal",
    },
  },
  { id: "seematch-02", scene: hall([queued(1, 1, 1, 1, CALLED)]), request: seeMatch(), status: 200, body: { id: 1, ...TWO_FIGHTERS, ...WAITING, phase: "called", red_inspected: true, blue_inspected: false } },
  { id: "seematch-03", scene: hall([queued(1, 1, 1, 1, READY)], { round_scores: inCombat(1) }), request: seeMatch(), status: 200, body: { status: "pending", in_combat: true, phase: "ready" } },
  {
    id: "seematch-04", scene: hall([match(1, 2, 0, null, null, { area_id: null, queue_position: null })]), request: seeMatch(), status: 200,
    body: { athlete_red_id: null, athlete_red_name: null, athlete_red_disqualified: false, athlete_blue_id: null, athlete_blue_name: null, athlete_blue_disqualified: false, area_id: null, queue_position: null, phase: "pending" },
  },
  {
    id: "seematch-05", scene: hall(pending(1, [1, 1]), { registrations: [registration(1, { weigh_in_status: "NO_SHOW" }), registration(2), registration(3, { athlete_id: 2, category_id: 2, weigh_in_status: "DISQUALIFIED" })] }),
    request: seeMatch(), status: 200, body: { athlete_red_disqualified: true, athlete_blue_disqualified: false },
  },
  { id: "seematch-06", scene: hall(pending(1, [1, EXHIBITION]), { registrations: [registration(1, { weigh_in_status: "DISQUALIFIED" })] }), request: seeMatch(), status: 200, body: { id: 1, athlete_red_disqualified: false } },
  { id: "seematch-07", scene: hall(pending(1, [1, 1])), request: seeMatch(99), status: 404, body: NO_MATCH },
  { id: "seematch-08", scene: hall(pending(1, [1, 1])), request: seeMatch(1, "garbage"), status: 200, body: { id: 1 } },
  { id: "seematch-09", scene: hall([]), request: seeMatch("abc"), status: 422, body: problems(badPathId("match_id", "abc")) },
  { id: "seematch-10", scene: hall(pending(1, [1, 1]), { athletes: [SECRET_ATHLETE, athlete(2, 2)] }), request: seeMatch(), status: 200, body: { athlete_red_name: "Atleta 1" }, absent: PRIVATE },
  { id: "seematch-11", scene: hall([queued(1, 1, 1, 1), queued(2, 1, null, null, automatic(1))]), request: seeMatch(2), status: 200, body: { id: 2, status: "walkover", winner_id: 1, phase: null, finished_at: null, win_method: null } },
];

const three = (values: Row = {}, more: Scene = {}, status?: string) => hall([queued(1, 1, 1, 1), queued(2, 1, 1, 2, values), queued(3, 1, 1, 3, CALLED)], more, status);
const OTHERS = { 1: FRESH, 3: CALLED };
type Change = (matchId?: number | string, who?: string | null) => Case["request"];
const changed = (id: string, scene: Scene, request: Case["request"], stored: Row, shown: object): Case => ({ id, scene, request, status: 200, body: { id: 2, ...shown }, after: { matches: { 2: stored, ...OTHERS } } });
const refused = (id: string, scene: Scene, request: Case["request"], status: number, answer: unknown, stays: Row = FRESH): Case => ({ id, scene, request, status, body: answer, after: { matches: { 2: stays, ...OTHERS } } });
const nobodyElse = (ids: [string, string], scene: Scene, change: Change, who: string, stays: Row): Case[] => [refusedTo(ids[0], scene, change(2, who), { matches: { 2: stays } }), refusedTo(ids[1], scene, change(2, null), { matches: { 2: stays } })];

const SHOWN_CALLED = { phase: "called", red_inspected: false, blue_inspected: false };
const JUST_CALLED: Row = { phase: "CALLED", red_inspected: 0, blue_inspected: 0 };
const called = (id: string, scene: Scene, request = callMatch()) => changed(id, scene, request, JUST_CALLED, SHOWN_CALLED);
const notCalled = (id: string, scene: Scene, text: string, stays?: Row) => refused(id, scene, callMatch(), 409, detail(text), stays);
const CALL_OVER = "El combate ya terminó: no se puede llamar";
const CALL_STARTED = "El combate ya tiene rounds cargados: no se puede llamar";
const CALL_WITHOUT_RIVAL = "El combate todavía no tiene ambos atletas definidos: no se puede llamar";
const CALL_REPEATED = "El combate ya fue llamado";
const CALL_OUT_OF_TIME = "Solo se puede llamar un combate con el torneo en curso";

const calling: Case[] = [
  {
    ...called("call-01", three()), absent: ["recorded_by", "estimated_start_at", "bracket"],
    body: { id: 2, round_number: 1, slot: 2, next_match_id: null, ...TWO_FIGHTERS, ...WAITING, area_id: 1, queue_position: 2, ...SHOWN_CALLED },
  },
  notCalled("call-02", three(CALLED), CALL_REPEATED, CALLED),
  notCalled("call-03", three(READY), CALL_REPEATED, READY),
  notCalled("call-04", three(points(1)), CALL_OVER),
  notCalled("call-05", three({ ...automatic(1), area_id: null, queue_position: null }), CALL_OVER),
  notCalled("call-06", three({ status: "BYE", winner_id: 1, athlete_blue_id: null, area_id: null, queue_position: null }), CALL_OVER),
  notCalled("call-07", three({}, { round_scores: inCombat(2) }), CALL_STARTED),
  notCalled("call-08", three(CALLED, { round_scores: inCombat(2) }), CALL_STARTED, CALLED),
  notCalled("call-09", three({ athlete_red_id: null }), CALL_WITHOUT_RIVAL),
  notCalled("call-10", three({ athlete_blue_id: null }), CALL_WITHOUT_RIVAL),
  notCalled("call-11", three({}, {}, "REGISTRATION_OPEN"), CALL_OUT_OF_TIME),
  notCalled("call-12", three(points(1), {}, "FINISHED"), CALL_OUT_OF_TIME),
  refused("call-13", three(), callMatch(99), 404, NO_MATCH),
  called("call-14", three(), callMatch(2, "admin")),
  called("call-15", three(), callMatch(2, "chief")),
  ...nobodyElse(["call-16", "call-17"], three(), callMatch, "inspector", FRESH),
  called("call-18", three({ bracket_id: EXHIBITION })),
  called("call-19", three({ area_id: null, queue_position: null })),
  called("call-20", three(), callMatch(2, "table", "{")),
  refused("call-21", three(), callMatch("abc"), 422, problems(badPathId("match_id", "abc"))),
  notCalled("call-22", three({ status: "NO_CONTEST", athlete_red_id: null, athlete_blue_id: null, area_id: null, queue_position: null }), CALL_OVER),
  notCalled("call-23", three(points(1), { round_scores: inCombat(2) }), CALL_OVER),
];

const SHOWN_FRESH = { phase: "pending", red_inspected: false, blue_inspected: false };
const uncalled = (id: string, scene: Scene, request = undoCall()) => changed(id, scene, request, FRESH, SHOWN_FRESH);
const notUncalled = (id: string, scene: Scene, text: string, stays?: Row) => refused(id, scene, undoCall(), 409, detail(text), stays);
const UNDO_OUT_OF_TIME = "Solo se puede deshacer un llamado con el torneo en curso";
const UNDO_NOT_CALLED = "El combate no fue llamado";

const undoing: Case[] = [
  { ...uncalled("uncall-01", three(CALLED)), body: { id: 2, ...TWO_FIGHTERS, ...WAITING, area_id: 1, queue_position: 2, ...SHOWN_FRESH } },
  uncalled("uncall-02", three(READY)),
  notUncalled("uncall-03", three(), UNDO_NOT_CALLED),
  notUncalled("uncall-04", three(READY, { round_scores: inCombat(2) }), "El combate ya tiene rounds cargados: no se puede deshacer el llamado", READY),
  notUncalled("uncall-05", three({ ...READY, ...points(1) }, { round_scores: inCombat(2) }), "El combate ya terminó: no se puede deshacer el llamado", READY),
  notUncalled("uncall-06", three(CALLED, {}, "FINISHED"), UNDO_OUT_OF_TIME, CALLED),
  notUncalled("uncall-07", three({}, {}, "REGISTRATION_OPEN"), UNDO_OUT_OF_TIME),
  refused("uncall-08", three(CALLED), undoCall(99), 404, NO_MATCH, CALLED),
  uncalled("uncall-09", three(CALLED), undoCall(2, "chief")),
  ...nobodyElse(["uncall-10", "uncall-11"], three(CALLED), undoCall, "inspector", CALLED),
  { ...called("uncall-12", three(READY)), before: [undoCall()] },
  refused("uncall-13", three(CALLED), undoCall("abc"), 422, problems(badPathId("match_id", "abc")), CALLED),
  uncalled("uncall-14", three(CALLED), undoCall(2, "admin")),
  notUncalled("uncall-15", three({}, { round_scores: inCombat(2) }), "El combate ya tiene rounds cargados: no se puede deshacer el llamado"),
];

const BLUE_ONLY: Row = { phase: "CALLED", red_inspected: 0, blue_inspected: 1 };
const shownPhase = ({ phase, red_inspected, blue_inspected }: Row) => ({ phase: String(phase).toLowerCase(), red_inspected: red_inspected === 1, blue_inspected: blue_inspected === 1 });
const inspected = (id: string, from: Row, body: unknown, to: Row, who = "inspector") => changed(id, three(from), inspectMatch(body, who), to, shownPhase(to));
const notInspected = (id: string, scene: Scene, body: unknown, status: number, answer: unknown, stays: Row = JUST_CALLED) => refused(id, scene, inspectMatch(body), status, answer, stays);
const BOTH = { red_inspected: true, blue_inspected: true };
const NOT_A_BOOLEAN = "Tiene que ser true o false";
const inspectingAs = (matchId?: number | string, who: string | null = "inspector") => inspectMatch(BOTH, who, matchId);

const inspecting: Case[] = [
  { ...inspected("inspect-01", JUST_CALLED, { red_inspected: true }, CALLED), body: { id: 2, ...TWO_FIGHTERS, ...WAITING, area_id: 1, queue_position: 2, phase: "called", red_inspected: true, blue_inspected: false } },
  inspected("inspect-02", JUST_CALLED, { blue_inspected: true }, BLUE_ONLY),
  inspected("inspect-03", JUST_CALLED, BOTH, READY),
  inspected("inspect-04", CALLED, { blue_inspected: true }, READY),
  inspected("inspect-05", BLUE_ONLY, { red_inspected: true }, READY),
  inspected("inspect-06", READY, { red_inspected: false }, BLUE_ONLY),
  inspected("inspect-07", READY, { blue_inspected: false }, CALLED),
  inspected("inspect-08", READY, { red_inspected: false, blue_inspected: false }, JUST_CALLED),
  inspected("inspect-09", CALLED, {}, CALLED),
  inspected("inspect-10", READY, { red_inspected: null, blue_inspected: null }, READY),
  inspected("inspect-11", CALLED, { red_inspected: false, blue_inspected: true }, BLUE_ONLY),
  inspected("inspect-12", JUST_CALLED, { red_inspected: "yes", blue_inspected: 1 }, READY),
  inspected("inspect-13", JUST_CALLED, { red_inspected: true, phase: "ready", winner_id: 1 }, CALLED),
  notInspected("inspect-14", three(), BOTH, 409, detail("El combate no fue llamado: no se puede marcar la inspección"), FRESH),
  notInspected("inspect-15", three(READY, { round_scores: inCombat(2) }), { red_inspected: false }, 409, detail("El combate ya tiene rounds cargados: no se puede marcar la inspección"), READY),
  notInspected("inspect-16", three({ ...READY, ...points(1) }, { round_scores: inCombat(2) }), { red_inspected: false }, 409, detail("El combate ya terminó: no se puede marcar la inspección"), READY),
  notInspected("inspect-17", three(JUST_CALLED, {}, "FINISHED"), BOTH, 409, detail("Solo se puede marcar la inspección con el torneo en curso")),
  refused("inspect-18", three(JUST_CALLED), inspectMatch(BOTH, "inspector", 99), 404, NO_MATCH, JUST_CALLED),
  inspected("inspect-19", JUST_CALLED, BOTH, READY, "admin"),
  inspected("inspect-20", JUST_CALLED, BOTH, READY, "chief"),
  ...nobodyElse(["inspect-21", "inspect-22"], three(JUST_CALLED), inspectingAs, "table", JUST_CALLED),
  notInspected("inspect-23", three(JUST_CALLED), { red_inspected: "si", blue_inspected: 1.5 }, 422, problems(inBody("bool_parsing", "red_inspected", NOT_A_BOOLEAN, "si"), inBody("bool_type", "blue_inspected", NOT_A_BOOLEAN, 1.5))),
  { id: "inspect-24", scene: three(JUST_CALLED), request: inspectMatch("{", null), status: 422, body: BROKEN_JSON },
  { ...refused("inspect-25", three(JUST_CALLED), { ...inspectMatch(BOTH), body: "" }, 422, problems({ type: "missing", loc: ["body"], msg: "Falta el cuerpo de la petición" }), JUST_CALLED) },
  notInspected("inspect-26", three({}, {}, "REGISTRATION_OPEN"), BOTH, 409, detail("Solo se puede marcar la inspección con el torneo en curso"), FRESH),
  { ...inspected("inspect-27", JUST_CALLED, BOTH, READY), scene: three({ ...JUST_CALLED, bracket_id: EXHIBITION }) },
  notInspected("inspect-28", three({}, { round_scores: inCombat(2) }), BOTH, 409, detail("El combate ya tiene rounds cargados: no se puede marcar la inspección"), FRESH),
];

export const calls = [...seeing, ...calling, ...undoing, ...inspecting];
