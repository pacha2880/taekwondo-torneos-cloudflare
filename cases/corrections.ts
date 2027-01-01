import { CALLED, READY } from "./areas.ts";
import { above, badPathId, below, BROKEN_JSON, FORBIDDEN, inBody, missing, MISSING_TOKEN, problems, tooMany } from "./errors.ts";
import { correctMatch, seeCorrections, seeLive, watchLive } from "./requests.ts";
import { athlete, automatic, bracket, type Case, category, detail, fourFighters, match, NOW_SHOWN, NOW_STORED, podiums, points, ranking, registration, type Row, round, scene, type Scene, twoFighters, withdrawal, withTournament } from "./scene.ts";

const scored = (...rounds: [red: number, blue: number][]) => rounds.map(([red_points, blue_points]) => ({ red_points, blue_points }));
const RED_WINS = scored([5, 3], [5, 3]);
const BLUE_WINS = scored([3, 5], [3, 5]);
const FINISHED_BY_RED: Row = { status: "FINISHED", winner_id: 1, win_method: "POINTS", finished_at: "2026-11-15 13:30:00.000000" };
const RED_ROUNDS = { round_scores: [round(1, 1, 1, 5, 3, 1), round(2, 1, 2, 5, 3, 1)] };
const NO_CONTEST: Row = { status: "NO_CONTEST", winner_id: null };
const semifinals = (final: Row = {}, more: Scene = {}) => fourFighters(points(1), points(3), final, { ...RED_ROUNDS, ...more });
const single = (values: Row = {}, more: Scene = {}) => twoFighters({ ...FINISHED_BY_RED, ...values }, { ...RED_ROUNDS, ...more });
const finalWonByRed = () => fourFighters(points(1), NO_CONTEST, automatic(1), RED_ROUNDS);
const semifinalWonByBlue = (final: Row, rival: number | null = null, more: Row[] = []) =>
  scene({
    athletes: [1, 2, 3, 4, 5, 6].map((id) => athlete(id, (id % 3) + 1)),
    registrations: [1, 2, 3, 4, 5, 6].map((id) => registration(id)),
    brackets: [bracket(8)],
    matches: [
      match(1, 1, 0, 1, 2, { next_match_id: 5, ...(rival ? points(1) : NO_CONTEST) }),
      match(2, 1, 1, 3, 4, { next_match_id: 5, ...(rival ? points(3) : NO_CONTEST) }),
      match(3, 1, 2, 5, 6, { next_match_id: 6, ...points(5) }),
      match(4, 1, 3, null, null, { next_match_id: 6, ...NO_CONTEST }),
      match(5, 2, 0, rival && 1, rival && 3, { next_match_id: 7, ...(rival ? points(rival) : NO_CONTEST) }),
      match(6, 2, 1, 5, null, { next_match_id: 7, ...automatic(5) }),
      match(7, 3, 0, rival, 5, final),
    ],
    round_scores: [round(1, 3, 1, 5, 3, 5), round(2, 3, 2, 5, 3, 5), ...more],
  });
const correctQuarterfinal = correctMatch({ round_scores: BLUE_WINS }, 3);
const pathWasFought = (id: string, final: Row, more: Row[] = []): Case => ({
  id, scene: semifinalWonByBlue(final, 1, more), request: correctQuarterfinal, status: 409, body: NEXT_WAS_FOUGHT,
  after: { matches: { 3: { winner_id: 5 }, 6: { athlete_red_id: 5, winner_id: 5, status: "WALKOVER" }, 7: { athlete_red_id: 1, athlete_blue_id: 5 } }, round_scores: { 1: { red_points: 5, blue_points: 3, recorded_by: "table" } } }, count: { match_corrections: 0 },
});
const untouched = { matches: { 1: { status: "FINISHED", winner_id: 1, win_method: "POINTS" }, 3: { athlete_red_id: 1, athlete_blue_id: 3 } }, round_scores: { 1: { red_points: 5, blue_points: 3, recorded_by: "table" } } };
const refused = (id: string, scene: Scene, body: unknown, status: number, answer: object, after: Case["after"] = { round_scores: untouched.round_scores }): Case => ({ id, scene, request: correctMatch(body), status, body: answer, after });
const corrected = (id: string, scene: Scene, body: unknown, answer: object, after: Case["after"] = {}, request = correctMatch(body)): Case => ({ id, scene, request, status: 200, body: answer, after });

const NOT_CORRECTABLE = detail("Solo se corrige un combate con un resultado cargado (no un pase directo, un ganado sin pelear automático ni uno pendiente)");
const TOO_LATE = detail("Pasó el plazo para corregir este combate");
const NOT_IN_PROGRESS = detail("Solo se puede corregir un combate con el torneo en curso");
const NOT_A_SIDE = detail("El ganador no es uno de los dos lados del combate");
const NEXT_WAS_FOUGHT = detail("El combate siguiente ya se peleó: no se puede cambiar el ganador");
const NO_MATCH = detail("Combate no encontrado");
const nobodyReaches = (rounds: number) => detail(`Ningún lado llega a ${rounds} rounds ganados`);

const correcting: Case[] = [
  corrected(
    "correct-01", semifinals(READY), { round_scores: scored([3, 5], [5, 3], [1, 9]) },
    {
      id: 1, round_number: 1, slot: 0, status: "finished", winner_id: 2, winner_name: "Atleta 2", win_method: "points", forfeited_athlete_id: null, finished_at: "2026-11-15T13:30:00Z", next_match_id: 3, phase: null, in_combat: false, area_id: 1, queue_position: 1,
      round_scores: [{ id: 3, match_id: 1, round_number: 1, red_points: 3, blue_points: 5, round_winner_id: 2 }, { id: 4, round_number: 2, round_winner_id: 1 }, { id: 5, round_number: 3, red_points: 1, blue_points: 9, round_winner_id: 2 }],
    },
    {
      matches: { 1: { result_recorded_by: null, finished_at: "2026-11-15 13:30:00.000000" }, 3: { athlete_red_id: 2, athlete_blue_id: 3, phase: "CALLED", red_inspected: 0, blue_inspected: 1, status: "PENDING" } },
      round_scores: { 3: { recorded_by: "admin" } }, match_corrections: { 1: { match_id: 1, corrected_by: "admin", corrected_at: NOW_STORED } },
    },
  ),
  corrected("correct-02", semifinals({}, { round_scores: [...RED_ROUNDS.round_scores, round(3, 3, 1, 5, 3, 1)] }), { round_scores: scored([9, 1], [3, 5], [9, 1]) }, { winner_id: 1, round_scores: [{ red_points: 9 }, { round_winner_id: 2 }, { round_number: 3 }] }, { matches: { 3: { athlete_red_id: 1, status: "PENDING" } } }),
  { id: "correct-03", scene: semifinals(), request: correctMatch({ round_scores: RED_WINS }, 99), status: 404, body: NO_MATCH },
  refused("correct-04", withTournament({ status: "FINISHED" }, semifinals()), { round_scores: BLUE_WINS }, 409, NOT_IN_PROGRESS, untouched),
  refused("correct-05", withTournament({ status: "REGISTRATION_OPEN" }, twoFighters()), { round_scores: BLUE_WINS }, 409, NOT_IN_PROGRESS, {}),
  refused("correct-06", twoFighters(), { round_scores: BLUE_WINS }, 409, NOT_CORRECTABLE, { matches: { 1: { status: "PENDING", winner_id: null } } }),
  refused("correct-07", fourFighters({ status: "BYE", winner_id: 1, athlete_blue_id: null }), { round_scores: RED_WINS }, 409, NOT_CORRECTABLE, {}),
  refused("correct-08", twoFighters(automatic(1)), { round_scores: RED_WINS }, 409, NOT_CORRECTABLE, {}),
  refused("correct-09", twoFighters(NO_CONTEST), { round_scores: RED_WINS }, 409, NOT_CORRECTABLE, {}),
  corrected("correct-10", single(), { round_scores: BLUE_WINS }, { winner_id: 2 }),
  refused("correct-11", single({ finished_at: "2026-11-15 13:29:59.999000" }), { round_scores: BLUE_WINS }, 409, TOO_LATE),
  refused("correct-12", withTournament({ correction_window_minutes: 29 }, single()), { round_scores: BLUE_WINS }, 409, TOO_LATE),
  corrected("correct-13", withTournament({ correction_window_minutes: 240 }, single({ finished_at: "2026-11-15 10:00:00.000000" })), { round_scores: BLUE_WINS }, { winner_id: 2, finished_at: "2026-11-15T10:00:00Z" }),
  refused("correct-14", single(), { round_scores: scored([5, 3], [4, 4]), winner_id: 99 }, 422, detail("El round 2 no puede terminar en empate")),
  refused("correct-15", single(), { round_scores: scored([5, 3]), winner_id: 3 }, 422, NOT_A_SIDE),
  refused("correct-16", single(), { round_scores: scored([5, 3], [3, 5]) }, 422, nobodyReaches(2)),
  refused("correct-17", single(), { round_scores: [] }, 422, nobodyReaches(2)),
  refused("correct-18", single({}, { categories: [category(1, { rounds_to_win: 3 })] }), { round_scores: RED_WINS }, 422, nobodyReaches(3)),
  refused("correct-19", single(), { round_scores: scored([5, 3], [5, 3], [3, 5]) }, 422, detail("El combate ya estaba decidido antes del último round")),
  refused("correct-20", single(), { round_scores: BLUE_WINS, winner_id: 1 }, 422, detail("El ganador enviado no es el que sale de los rounds")),
  corrected("correct-21", single(), { round_scores: BLUE_WINS, winner_id: 2, win_method: "points" }, { winner_id: 2, win_method: "points" }),
  refused("correct-22", single(), { round_scores: [], win_method: "withdrawal" }, 422, detail("Falta el ganador (`winner_id`)")),
  corrected("correct-23", semifinals(), { round_scores: [], win_method: "withdrawal", winner_id: 2 }, { status: "walkover", winner_id: 2, forfeited_athlete_id: 1, win_method: "withdrawal", round_scores: [], finished_at: "2026-11-15T13:30:00Z" }, { matches: { 1: { result_recorded_by: "admin" }, 3: { athlete_red_id: 2 } } }),
  corrected("correct-24", semifinals(), { round_scores: scored([3, 5]), win_method: "disqualification", winner_id: 1 }, { status: "finished", winner_id: 1, forfeited_athlete_id: 2, win_method: "disqualification", round_scores: [{ round_winner_id: 2 }] }, { matches: { 1: { result_recorded_by: "admin" } } }),
  refused("correct-25", single(), { round_scores: BLUE_WINS, win_method: "withdrawal", winner_id: 1 }, 422, detail("Los rounds ya le dan la victoria por puntos al otro lado")),
  corrected("correct-26", single(), { round_scores: scored([5, 3], [5, 3], [5, 3]), win_method: "withdrawal", winner_id: 1 }, { status: "finished", winner_id: 1, forfeited_athlete_id: 2, win_method: "withdrawal" }),
  corrected("correct-27", twoFighters(withdrawal(1, 2)), { round_scores: RED_WINS }, { status: "finished", winner_id: 1, forfeited_athlete_id: null, win_method: "points" }, { matches: { 1: { result_recorded_by: null } } }),
  refused("correct-28", semifinals({}, { round_scores: [...RED_ROUNDS.round_scores, round(3, 3, 1, 5, 3, 1)] }), { round_scores: BLUE_WINS }, 409, NEXT_WAS_FOUGHT, untouched),
  refused("correct-29", semifinals(points(3)), { round_scores: BLUE_WINS }, 409, NEXT_WAS_FOUGHT, untouched),
  corrected("correct-30", finalWonByRed(), { round_scores: BLUE_WINS }, { winner_id: 2 }, { matches: { 3: { athlete_red_id: 2, athlete_blue_id: null, winner_id: 2, status: "WALKOVER", phase: "PENDING", win_method: null, forfeited_athlete_id: null, finished_at: null, result_recorded_by: null } }, match_corrections: { 1: { match_id: 1 } } }),
  { id: "correct-31", scene: semifinals(READY, { round_scores: [round(1, 2, 1, 5, 3, 3), round(2, 2, 2, 5, 3, 3)] }), request: correctMatch({ round_scores: BLUE_WINS }, 2), status: 200, body: { id: 2, winner_id: 4 }, after: { matches: { 3: { athlete_red_id: 1, athlete_blue_id: 4, phase: "CALLED", red_inspected: 1, blue_inspected: 0 } } } },
  corrected("correct-32", semifinals({ ...CALLED, red_inspected: 0, blue_inspected: 1 }), { round_scores: BLUE_WINS }, { winner_id: 2 }, { matches: { 3: { athlete_red_id: 2, phase: "CALLED", red_inspected: 0, blue_inspected: 1 } } }),
  corrected("correct-33", semifinals(), { round_scores: BLUE_WINS }, { winner_id: 2 }, { matches: { 3: { athlete_red_id: 2, phase: "PENDING", red_inspected: 0, blue_inspected: 0 } } }),
  corrected("correct-34", semifinals(READY), { round_scores: RED_WINS }, { winner_id: 1 }, { matches: { 3: { athlete_red_id: 1, ...READY } }, match_corrections: { 1: { match_id: 1 } } }),
  { id: "correct-35", scene: single(), before: [podiums(), correctMatch({ round_scores: BLUE_WINS })], request: podiums(), status: 200, body: [{ gold: { id: 2 }, silver: { id: 1 } }] },
  refused("correct-36", single({}, { brackets: [bracket(2, { category_id: null, name: "Exhibición 1" })], categories: [category(1, { rounds_to_win: 1 })] }), { round_scores: scored([3, 5]) }, 422, nobodyReaches(2)),
  { id: "correct-37", scene: semifinals(), request: correctMatch({ round_scores: BLUE_WINS }, 1, "table"), status: 403, body: FORBIDDEN, after: untouched },
  { id: "correct-38", scene: semifinals(), request: correctMatch({ round_scores: BLUE_WINS }, 1, null), status: 401, body: MISSING_TOKEN, after: untouched },
  corrected("correct-39", semifinals(), {}, { winner_id: 2 }, { match_corrections: { 1: { corrected_by: "chief" } }, round_scores: { 3: { recorded_by: "chief" } }, matches: { 1: { result_recorded_by: "chief" } } }, correctMatch({ round_scores: scored([3, 5]), win_method: "withdrawal", winner_id: 2 }, 1, "chief")),
  { id: "correct-40", scene: semifinals(), request: correctMatch("{", 1, null), status: 422, body: BROKEN_JSON },
  refused("correct-41", semifinals(), {}, 422, problems(missing("round_scores", {}))),
  refused("correct-42", semifinals(), { round_scores: [{ red_points: "x" }], win_method: "otro", winner_id: 0 }, 422, problems(
    inBody("int_parsing", ["round_scores", 0, "red_points"], "Tiene que ser un número entero", "x"), missing(["round_scores", 0, "blue_points"], { red_points: "x" }),
    inBody("enum", "win_method", "Tiene que ser uno de: 'points', 'withdrawal' o 'disqualification'", "otro", { expected: "'points', 'withdrawal' or 'disqualification'" }), below("winner_id", 1, 0),
  )),
  refused("correct-43", semifinals(), { round_scores: scored(...Array<[number, number]>(21).fill([5, 3])) }, 422, problems(tooMany("round_scores", 20, scored(...Array<[number, number]>(21).fill([5, 3]))))),
  refused("correct-44", semifinals(), { round_scores: scored(...Array<[number, number]>(20).fill([5, 3])) }, 422, detail("El combate ya estaba decidido antes del último round")),
  { id: "correct-45", scene: semifinals(), request: correctMatch({ round_scores: RED_WINS }, "abc"), status: 422, body: problems(badPathId("match_id", "abc")) },
  corrected("correct-46", semifinals(), { round_scores: scored([-3, -5], [2147483647, -2147483648]), winner_id: null, status: "bye", phase: "ready" }, { status: "finished", winner_id: 1, round_scores: [{ red_points: -3 }, { red_points: 2147483647 }] }),
  refused("correct-47", semifinals(), { round_scores: [{ red_points: 2147483648, blue_points: 0, round_number: 7 }, 5], win_method: null }, 422, problems(
    above(["round_scores", 0, "red_points"], 2147483647, 2147483648), inBody("model_attributes_type", ["round_scores", 1], "Tiene que ser un objeto JSON", 5),
    inBody("enum", "win_method", "Tiene que ser uno de: 'points', 'withdrawal' o 'disqualification'", null, { expected: "'points', 'withdrawal' or 'disqualification'" }),
  )),
  { id: "correct-48", scene: semifinals(), before: [seeLive(), correctMatch({ round_scores: BLUE_WINS })], request: seeLive(), status: 200, body: { areas: [{ id: 1, next_matches: [{ id: 3, athlete_red_id: 2, athlete_red_name: "Atleta 2", athlete_red_club_name: "Águila" }] }, { id: 2 }] } },
  refused("correct-49", semifinals(), { round_scores: [], win_method: "disqualification", winner_id: 3 }, 422, NOT_A_SIDE),
  corrected("correct-50", twoFighters(withdrawal(1, 2)), { round_scores: [], win_method: "disqualification", winner_id: 2 }, { status: "walkover", winner_id: 2, forfeited_athlete_id: 1, win_method: "disqualification" }),
  refused("correct-51", withTournament({ correction_window_minutes: 29 }, twoFighters(automatic(1))), { round_scores: scored([4, 4]) }, 409, NOT_CORRECTABLE, {}),
  refused("correct-52", semifinals(points(3), {}), { round_scores: scored([3, 5]) }, 422, nobodyReaches(2), untouched),
  corrected("correct-53", semifinals(CALLED), { round_scores: BLUE_WINS }, { winner_id: 2 }, { matches: { 3: { athlete_red_id: 2, phase: "CALLED", red_inspected: 0, blue_inspected: 0 } } }),
  corrected("correct-54", finalWonByRed(), { round_scores: [], win_method: "withdrawal", winner_id: 2 }, { status: "walkover", winner_id: 2, forfeited_athlete_id: 1 }, { matches: { 3: { athlete_red_id: 2, winner_id: 2, status: "WALKOVER", forfeited_athlete_id: null, win_method: null } } }),
  {
    id: "correct-55", scene: fourFighters(NO_CONTEST, points(3), automatic(3), { round_scores: [round(1, 2, 1, 5, 3, 3), round(2, 2, 2, 5, 3, 3)] }), request: correctMatch({ round_scores: BLUE_WINS }, 2), status: 200, body: { id: 2, winner_id: 4 },
    after: { matches: { 3: { athlete_red_id: null, athlete_blue_id: 4, winner_id: 4, status: "WALKOVER" } } },
  },
  { id: "correct-56", scene: semifinalWonByBlue(automatic(5)), request: correctQuarterfinal, status: 200, body: { id: 3, winner_id: 6 }, after: { matches: { 6: { athlete_red_id: 6, athlete_blue_id: null, winner_id: 6, status: "WALKOVER" }, 7: { athlete_red_id: null, athlete_blue_id: 6, winner_id: 6, status: "WALKOVER" } } } },
  { id: "correct-57", scene: semifinalWonByBlue(READY, 1), request: correctQuarterfinal, status: 200, body: { id: 3, winner_id: 6 }, after: { matches: { 6: { athlete_red_id: 6, winner_id: 6, status: "WALKOVER" }, 7: { athlete_red_id: 1, athlete_blue_id: 6, winner_id: null, status: "PENDING", phase: "CALLED", red_inspected: 1, blue_inspected: 0 } } } },
  pathWasFought("correct-58", points(5)),
  pathWasFought("correct-59", {}, [round(3, 7, 1, 5, 3, 1)]),
  pathWasFought("correct-60", withdrawal(5, 1)),
  refused("correct-61", semifinals(withdrawal(1, 3)), { round_scores: BLUE_WINS }, 409, NEXT_WAS_FOUGHT, untouched),
  corrected("correct-62", finalWonByRed(), { round_scores: scored([9, 1], [9, 1]) }, { winner_id: 1, round_scores: [{ red_points: 9 }, { red_points: 9 }] }, { matches: { 3: { athlete_red_id: 1, winner_id: 1, status: "WALKOVER" } }, match_corrections: { 1: { match_id: 1 } } }),
  { id: "correct-63", scene: finalWonByRed(), before: [podiums(), correctMatch({ round_scores: BLUE_WINS })], request: podiums(), status: 200, body: [{ gold: { id: 2 }, silver: { id: 1 } }] },
  { id: "correct-64", scene: finalWonByRed(), before: [ranking(), correctMatch({ round_scores: BLUE_WINS })], request: ranking(), status: 200, body: [{ club_name: "Águila", gold: 1 }, { club_name: "Zorros", gold: 0 }] },
  {
    id: "correct-65", scene: semifinalWonByBlue({}, 1), request: watchLive(), status: 200,
    watched: [
      { receives: ["retry: 3000", { event: "snapshot", data: { areas: [{ id: 1, next_matches: [{ id: 7, athlete_blue_id: 5 }] }, { id: 2 }] } }] },
      { after: correctQuarterfinal, receives: [{ event: "area", data: { id: 1, next_matches: [{ id: 7, athlete_red_id: 1, athlete_blue_id: 6, athlete_blue_name: "Atleta 6" }] } }] },
    ],
  },
];

const LOGGED = (id: number, corrected_at: string, previous: object, matchId = 1): Row => ({ id, match_id: matchId, corrected_by: "admin", corrected_at, previous: JSON.stringify(previous) });
const BY_POINTS = { status: "finished", winner_id: 1, win_method: "points", forfeited_athlete_id: null, round_scores: [{ round_number: 1, red_points: 5, blue_points: 3 }, { round_number: 2, red_points: 5, blue_points: 3 }] };
const BY_WITHDRAWAL = { status: "walkover", winner_id: 2, win_method: "withdrawal", forfeited_athlete_id: 1, round_scores: [] };
const seen = (id: string, scene: Scene, body: object[], request = seeCorrections()): Case => ({ id, scene, request, status: 200, body });

const listing: Case[] = [
  { ...seen("corrections-01", semifinals(), [{ id: 1, match_id: 1, corrected_by: "admin", corrected_at: NOW_SHOWN, previous: BY_POINTS }, { id: 2, corrected_by: "chief", previous: BY_WITHDRAWAL }]), before: [correctMatch({ round_scores: [], win_method: "withdrawal", winner_id: 2 }), correctMatch({ round_scores: BLUE_WINS }, 1, "chief")] },
  seen("corrections-02", semifinals(), []),
  { id: "corrections-03", scene: semifinals(), request: seeCorrections(99), status: 404, body: NO_MATCH },
  { id: "corrections-04", scene: semifinals(), request: seeCorrections(1, "table"), status: 403, body: FORBIDDEN },
  { id: "corrections-05", scene: semifinals(), request: seeCorrections(1, null), status: 401, body: MISSING_TOKEN },
  seen("corrections-06", withTournament({ status: "FINISHED" }, semifinals({}, { match_corrections: [LOGGED(1, "2026-11-15 13:40:00.250000", BY_POINTS)] })), [{ id: 1, corrected_at: "2026-11-15T13:40:00.250000Z", previous: BY_POINTS }], seeCorrections(1, "chief")),
  seen("corrections-07", semifinals({}, { match_corrections: [LOGGED(1, "2026-11-15 13:50:00.000000", BY_POINTS), LOGGED(2, "2026-11-15 13:40:00.000000", BY_WITHDRAWAL), LOGGED(4, "2026-11-15 13:40:00.000000", BY_POINTS), LOGGED(3, "2026-11-15 13:30:00.000000", BY_POINTS, 2)] }), [{ id: 2 }, { id: 4 }, { id: 1 }]),
  { id: "corrections-08", scene: semifinals(), request: seeCorrections("abc"), status: 422, body: problems(badPathId("match_id", "abc")) },
  { ...seen("corrections-09", single({ status: "FINISHED", win_method: "DISQUALIFICATION", forfeited_athlete_id: 2 }, { round_scores: [round(2, 1, 1, 9, 1, 1)] }), [{ previous: { status: "finished", winner_id: 1, win_method: "disqualification", forfeited_athlete_id: 2, round_scores: [{ round_number: 1, red_points: 9, blue_points: 1 }] } }]), before: [correctMatch({ round_scores: BLUE_WINS })] },
];

export const corrections = [...correcting, ...listing];
