import { EMPTY_AREA, EXHIBITION, hall, inCombat, OUT_OF_THE_QUEUES, pending, queued, queuesAre } from "./areas.ts";
import { deleteArea, seeLive, watchLive } from "./requests.ts";
import { NOW_SHOWN, NOW_STORED, type Case, type Row, type Scene, athlete, automatic, bracket, category, detail, forfeit, fourFighters, loadRound, match, points, registration, round, scene, seeBracket, twoFighters, undo, withTournament, withdrawal } from "./scene.ts";

const finished = (base: ReturnType<typeof scene>) => withTournament({ status: "FINISHED" }, base);
const oneRoundForRed = { round_scores: [round(1, 1, 1, 5, 3, 1)] };
const twoRoundsForRed = { round_scores: [round(1, 1, 1, 5, 3, 1), round(2, 1, 2, 5, 3, 1)] };
const exhibition = twoFighters({}, { brackets: [bracket(2, { category_id: null, name: "Exhibición 1" })], categories: [category(1, { rounds_to_win: 1 })], ...oneRoundForRed });
const noContest = { status: "NO_CONTEST", winner_id: null };
const NOT_FOUGHT = detail("Este combate no se pelea (pase directo, ganado sin pelear o sin combate): no admite rounds");

const FINAL = 9;
const withoutArea = (id: number, bracketId: number, values: Row = {}) => queued(id, bracketId, null, null, { ...withdrawal(1, 2), ...values });
const beforeTheFinal = (bracketId = 1) => withoutArea(1, bracketId, { next_match_id: FINAL });
const final = (areaId: number | null, position: number | null, values: Row = {}, bracketId = 1) => queued(FINAL, bracketId, areaId, position, { round_number: 2, slot: 0, athlete_red_id: null, athlete_blue_id: 1, ...values });
const withoutRivals = { athlete_red_id: null, athlete_blue_id: null };
const returned = (id: string, rows: Row[], place: { area_id: number; queue_position: number }, after: Record<number, Row>, more: Scene = {}): Case => ({ id, scene: hall(rows, more), request: undo(1), status: 200, body: { status: "pending", ...place }, after: { matches: after, categories: { 1: { area_id: 1 }, 2: { area_id: 2 }, 3: { area_id: null } } } });
const areasShown = (...areas: [id: number, current: number | null, next: number[]][]) => ({ areas: areas.map(([id, current, next]) => ({ id, current_match: current && { id: current }, next_matches: next.map((matchId) => ({ id: matchId })) })) });
const withARound = (...others: Row[]) => hall([withoutArea(1, 1, { status: "FINISHED" }), ...others], { round_scores: inCombat(1, ...others.filter(({ queue_position }) => queue_position === 1).map(({ id }) => id as number)) });

const undoneWithoutArea: Case[] = [
  returned("undo-11", [beforeTheFinal(), queued(2, 2, 1, 1), final(1, 2), queued(4, 2, 1, 3)], { area_id: 1, queue_position: 2 }, { ...queuesAre({ 1: [2, 1, FINAL, 4] }), [FINAL]: { area_id: 1, queue_position: 3, ...withoutRivals } }),
  returned("undo-12", [beforeTheFinal(), ...pending(1, [2, 2]), final(2, 1), queued(4, 2, 2, 2)], { area_id: 2, queue_position: 1 }, queuesAre({ 1: [2], 2: [1, FINAL, 4] })),
  returned("undo-13", [beforeTheFinal(), queued(2, 2, 1, 3), final(1, 5), queued(4, 2, 1, 7, points(1))], { area_id: 1, queue_position: 5 }, { 2: { queue_position: 3 }, [FINAL]: { queue_position: 6 }, 4: { area_id: 1, queue_position: 8 } }),
  returned("undo-14", [withoutArea(1, 1), queued(2, 2, 1, 2), queued(3, 2, 1, 6, points(1))], { area_id: 1, queue_position: 7 }, { 2: { queue_position: 2 }, 3: { queue_position: 6 } }),
  returned("undo-15", [withoutArea(1, 3), ...pending(1, [2, 1], [3, 1]), ...pending(2, [4, 2], [5, 2]), ...pending(EMPTY_AREA, [6, 2])], { area_id: EMPTY_AREA, queue_position: 2 }, queuesAre({ 1: [2, 3], 2: [4, 5], [EMPTY_AREA]: [6, 1] })),
  returned("undo-16", [withoutArea(1, EXHIBITION), ...pending(1, [2, 1], [3, 1]), ...pending(2, [4, 2]), ...pending(EMPTY_AREA, [5, 2], [6, 2])], { area_id: 2, queue_position: 2 }, queuesAre({ 1: [2, 3], 2: [4, 1], [EMPTY_AREA]: [5, 6] })),
  returned("undo-17", [withoutArea(1, 3), ...pending(1, [2, 1], [3, 1]), ...pending(2, [4, 2]), ...pending(EMPTY_AREA, [5, 2])], { area_id: 2, queue_position: 2 }, queuesAre({ 2: [4, 1], [EMPTY_AREA]: [5] })),
  returned("undo-18", [beforeTheFinal(EXHIBITION), final(EMPTY_AREA, 1, {}, EXHIBITION)], { area_id: EMPTY_AREA, queue_position: 1 }, queuesAre({ [EMPTY_AREA]: [1, FINAL] })),
  returned("undo-19", [beforeTheFinal(), final(null, null), ...pending(1, [2, 2])], { area_id: 1, queue_position: 2 }, { ...queuesAre({ 1: [2, 1] }), [FINAL]: OUT_OF_THE_QUEUES }),
  { id: "undo-20", scene: withARound(queued(2, 2, 1, 2)), before: [undo(1)], request: seeLive(), status: 200, body: areasShown([1, 1, [2]], [2, null, []], [EMPTY_AREA, null, []]) },
  { id: "undo-21", scene: withARound(queued(2, 2, 1, 1)), before: [undo(1)], request: seeLive(), status: 200, body: areasShown([1, 2, [1]], [2, null, []], [EMPTY_AREA, null, []]) },
  {
    id: "undo-22", scene: hall([queued(1, 1, 1, 1, { ...withdrawal(1, 2), next_match_id: FINAL }), queued(FINAL, 1, 1, 2, { ...withdrawal(1, 2), round_number: 2, slot: 0 }), ...pending(2, [4, 2])]),
    before: [deleteArea(), undo(FINAL)], request: undo(1), status: 200, body: { status: "pending", area_id: EMPTY_AREA, queue_position: 1 },
    after: { matches: queuesAre({ 2: [4], [EMPTY_AREA]: [1, FINAL] }), categories: { 1: { area_id: null } } },
  },
  returned("undo-23", [queued(1, 1, 1, 2, { ...withdrawal(1, 2), next_match_id: FINAL }), queued(2, 2, 1, 1), queued(4, 2, 1, 3), final(2, 1)], { area_id: 1, queue_position: 2 }, queuesAre({ 1: [2, 1, 4], 2: [FINAL] })),
  {
    id: "undo-24", scene: hall([beforeTheFinal(), final(1, 1), queued(4, 2, 1, 2)]), request: watchLive(), status: 200,
    watched: [
      { receives: ["retry: 3000", { event: "snapshot", data: areasShown([1, null, [FINAL, 4]], [2, null, []], [EMPTY_AREA, null, []]) }] },
      { after: undo(1), receives: [{ event: "area", data: { id: 1, current_match: null, next_matches: [{ id: 1, queue_position: 1 }, { id: FINAL, queue_position: 2 }, { id: 4, queue_position: 3 }] } }] },
    ],
  },
];

export const matches: Case[] = [
  { id: "round-01", scene: twoFighters(), request: loadRound(99, 1, 5, 3), status: 404, body: detail("Combate no encontrado") },
  { id: "round-02", scene: finished(twoFighters(points(1))), request: loadRound(1, 1, 5, 3), status: 409, body: detail("Solo se pueden cargar resultados con el torneo en curso") },
  { id: "round-03", scene: twoFighters(points(1)), request: loadRound(1, 9, 5, 5), status: 409, body: detail("El combate ya está finalizado") },
  { id: "round-04", scene: twoFighters(withdrawal(1, 2)), request: loadRound(1, 1, 5, 3), status: 409, body: NOT_FOUGHT },
  { id: "round-05", scene: fourFighters({ status: "BYE", winner_id: 1, athlete_blue_id: null }), request: loadRound(1, 1, 5, 3), status: 409, body: NOT_FOUGHT },
  { id: "round-06", scene: fourFighters(noContest), request: loadRound(1, 1, 5, 3), status: 409, body: NOT_FOUGHT },
  { id: "round-07", scene: fourFighters(points(1)), request: loadRound(3, 9, 5, 5), status: 400, body: detail("El combate todavía no tiene ambos atletas definidos") },
  { id: "round-08", scene: twoFighters({}, oneRoundForRed), request: loadRound(1, 1, 5, 5), status: 409, body: detail("El round que sigue es el 2, no el 1; recargá el combate") },
  { id: "round-09", scene: twoFighters({}, oneRoundForRed), request: loadRound(1, 3, 5, 3), status: 409, body: detail("El round que sigue es el 2, no el 3; recargá el combate") },
  { id: "round-10", scene: twoFighters(), request: loadRound(1, 1, 4, 4), status: 422, body: detail("Un round no puede terminar en empate") },
  { id: "round-11", scene: twoFighters(), request: loadRound(1, 1, 3, 5), status: 201, body: { id: 1, match_id: 1, round_number: 1, red_points: 3, blue_points: 5, round_winner_id: 2 }, after: { round_scores: { 1: { round_winner_id: 2, recorded_by: "table" } }, matches: { 1: { status: "PENDING", winner_id: null, finished_at: null } } } },
  { id: "round-12", scene: fourFighters({}, {}, {}, oneRoundForRed), request: loadRound(1, 2, 9, 1), status: 201, after: { matches: { 1: { status: "FINISHED", winner_id: 1, win_method: "POINTS", finished_at: NOW_STORED, result_recorded_by: null, forfeited_athlete_id: null, area_id: 1, queue_position: 1 }, 3: { athlete_red_id: 1, athlete_blue_id: null, status: "PENDING" } } } },
  { id: "round-13", scene: twoFighters({}, oneRoundForRed), before: [loadRound(1, 2, 1, 9)], request: loadRound(1, 3, 1, 9), status: 201, after: { matches: { 1: { status: "FINISHED", winner_id: 2 } } } },
  { id: "round-14", scene: fourFighters({}, {}, {}, { round_scores: [round(1, 2, 1, 5, 3, 3)] }), request: loadRound(2, 2, 9, 1), status: 201, after: { matches: { 3: { athlete_red_id: null, athlete_blue_id: 3 } } } },
  { id: "round-15", scene: twoFighters({}, { categories: [category(1, { rounds_to_win: 1 })] }), request: loadRound(1, 1, 9, 1), status: 201, after: { matches: { 1: { status: "FINISHED", winner_id: 1 } } } },
  { id: "round-16", scene: exhibition, request: loadRound(1, 2, 9, 1), status: 201, after: { matches: { 1: { status: "FINISHED", winner_id: 1 } } } },
  { id: "round-17", scene: fourFighters({}, noContest, {}, oneRoundForRed), request: loadRound(1, 2, 9, 1), status: 201, after: { matches: { 3: { status: "WALKOVER", winner_id: 1, athlete_red_id: 1, athlete_blue_id: null, finished_at: null, win_method: null, result_recorded_by: null } } } },
  { id: "round-18", scene: fourFighters({}, points(3), {}, oneRoundForRed), request: loadRound(1, 2, 9, 1), status: 201, after: { matches: { 3: { status: "PENDING", winner_id: null, athlete_red_id: 1, athlete_blue_id: 3 } } } },
  { id: "round-19", scene: fourFighters({}, points(3)), request: loadRound(3, 1, 5, 3), status: 400, body: detail("El combate todavía no tiene ambos atletas definidos") },
  { id: "round-20", scene: { ...exhibition, round_scores: [] }, request: loadRound(1, 1, 9, 1), status: 201, after: { matches: { 1: { status: "PENDING", winner_id: null } } } },

  { id: "forfeit-01", scene: twoFighters(), request: forfeit(99, 1), status: 404, body: detail("Combate no encontrado") },
  { id: "forfeit-02", scene: finished(twoFighters()), request: forfeit(1, 1), status: 409, body: detail("Solo se puede registrar un retiro con el torneo en curso") },
  { id: "forfeit-03", scene: twoFighters(points(1)), request: forfeit(1, 1), status: 409, body: detail("Solo se puede registrar el retiro en un combate pendiente") },
  { id: "forfeit-04", scene: fourFighters(points(1)), request: forfeit(3, 1), status: 409, body: detail("El combate todavía no tiene ambos atletas definidos") },
  { id: "forfeit-05", scene: fourFighters(), request: forfeit(1, 3), status: 422, body: detail("El atleta no es uno de los dos lados del combate") },
  { id: "forfeit-06", scene: fourFighters(), request: forfeit(1, 1), status: 200, body: { status: "walkover", winner_id: 2, winner_name: "Atleta 2", forfeited_athlete_id: 1, win_method: "withdrawal", finished_at: NOW_SHOWN, phase: null }, after: { matches: { 1: { result_recorded_by: "table", finished_at: NOW_STORED }, 3: { athlete_red_id: 2 } } } },
  { id: "forfeit-07", scene: twoFighters({}, oneRoundForRed), request: forfeit(1, 1, { win_method: "disqualification" }), status: 200, body: { status: "finished", winner_id: 2, forfeited_athlete_id: 1, win_method: "disqualification", in_combat: false, round_scores: [{ id: 1, round_number: 1 }] } },
  { id: "forfeit-08", scene: fourFighters({}, noContest), request: forfeit(1, 1), status: 200, after: { matches: { 3: { status: "WALKOVER", winner_id: 2, forfeited_athlete_id: null, finished_at: null, win_method: null, result_recorded_by: null } } } },
  { id: "forfeit-09", scene: fourFighters({}, points(3)), request: forfeit(3, 3), status: 409, body: detail("El combate todavía no tiene ambos atletas definidos") },
  { id: "forfeit-10", scene: twoFighters(automatic(1)), request: forfeit(1, 1), status: 409, body: detail("Solo se puede registrar el retiro en un combate pendiente") },
  { id: "forfeit-11", scene: twoFighters(noContest), request: forfeit(1, 1), status: 409, body: detail("Solo se puede registrar el retiro en un combate pendiente") },

  { id: "undo-01", scene: twoFighters(), request: undo(99), status: 404, body: detail("Combate no encontrado") },
  { id: "undo-02", scene: finished(twoFighters(withdrawal(1, 2))), request: undo(1), status: 409, body: detail("Solo se puede deshacer un retiro con el torneo en curso") },
  { id: "undo-03", scene: twoFighters(automatic(1)), request: undo(1), status: 409, body: detail("Este combate no tiene un retiro para deshacer") },
  { id: "undo-04", scene: twoFighters({ ...withdrawal(1, 2), status: "FINISHED" }, twoRoundsForRed), request: undo(1), status: 409, body: detail("Los rounds cargados ya le dan la victoria por puntos a un lado: no hay un retiro para deshacer") },
  { id: "undo-05", scene: fourFighters(withdrawal(1, 2), points(3), {}, { round_scores: [round(1, 3, 1, 5, 3, 1)] }), request: undo(1), status: 409, body: detail("El ganador ya avanzó y su siguiente combate ya se resolvió o tiene rounds: no se puede deshacer el retiro") },
  { id: "undo-06", scene: fourFighters(withdrawal(1, 2), noContest, automatic(1)), request: undo(1), status: 409, body: detail("El ganador ya avanzó y su siguiente combate ya se resolvió o tiene rounds: no se puede deshacer el retiro") },
  { id: "undo-07", scene: fourFighters(withdrawal(1, 2), points(3), { phase: "READY", red_inspected: 1, blue_inspected: 1 }), request: undo(1), status: 200, body: { status: "pending", winner_id: null, forfeited_athlete_id: null, win_method: null, finished_at: null, phase: "pending" }, after: { matches: { 1: { result_recorded_by: null }, 3: { athlete_red_id: null, athlete_blue_id: 3, phase: "PENDING", red_inspected: 0, blue_inspected: 0 } } } },
  { id: "undo-08", scene: twoFighters({ ...withdrawal(2, 1), status: "FINISHED" }, oneRoundForRed), request: undo(1), status: 200, body: { status: "pending", in_combat: true, round_scores: [{ round_number: 1 }] } },
  { id: "undo-09", scene: twoFighters({ ...withdrawal(2, 1), status: "FINISHED" }, { round_scores: [round(1, 1, 1, 3, 5, 2), round(2, 1, 2, 3, 5, 2)] }), request: undo(1), status: 409, body: detail("Los rounds cargados ya le dan la victoria por puntos a un lado: no hay un retiro para deshacer") },
  { id: "undo-10", scene: twoFighters({ ...withdrawal(2, 1), status: "FINISHED" }, { round_scores: [round(1, 1, 1, 5, 3, 1), round(2, 1, 2, 3, 5, 2)] }), request: undo(1), status: 200, body: { status: "pending", in_combat: true } },
  ...undoneWithoutArea,

  { id: "bracket-01", scene: scene(), request: seeBracket(99), status: 404, body: detail("Categoría no encontrada") },
  { id: "bracket-02", scene: scene(), request: seeBracket(), status: 404, body: detail("Esta categoría todavía no tiene una llave") },
  { id: "bracket-03", scene: fourFighters(points(1), {}, {}, { round_scores: [round(2, 1, 1, 5, 3, 1), round(1, 1, 2, 5, 3, 1)] }), request: seeBracket(), status: 200, body: { id: 1, category_id: 1, tournament_id: 1, name: null, size: 4, generated_at: "2026-11-15T13:00:00", matches: [{ id: 1, athlete_red_name: "Atleta 1", winner_name: "Atleta 1", next_match_id: 3, status: "finished", round_scores: [{ round_number: 1 }, { round_number: 2 }], phase: null, finished_at: "2026-11-15T13:30:00Z" }, { id: 2, status: "pending", in_combat: false, phase: "pending" }, { id: 3, athlete_red_id: 1, athlete_blue_id: null, athlete_blue_name: null, next_match_id: null }] } },
  { id: "bracket-04", scene: scene({ athletes: [athlete(1, 1), athlete(2, 2)], categories: [category(1), category(2)], registrations: [registration(1), registration(2, { weigh_in_status: "NO_SHOW" }), registration(3, { athlete_id: 1, category_id: 2, weigh_in_status: "DISQUALIFIED" })], brackets: [bracket(2)], matches: [match(1, 1, 0, 1, 2, automatic(1))] }), request: seeBracket(), status: 200, body: { matches: [{ athlete_red_disqualified: false, athlete_blue_disqualified: true, status: "walkover" }] } },
  { id: "bracket-05", scene: twoFighters({ finished_at: "2026-11-15 13:30:00.250000", status: "FINISHED", winner_id: 1, win_method: "POINTS" }), request: seeBracket(), status: 200, body: { matches: [{ finished_at: "2026-11-15T13:30:00.250000Z" }] } },
  { id: "bracket-06", scene: twoFighters({ phase: "CALLED", red_inspected: 1 }), request: seeBracket(), status: 200, body: { matches: [{ phase: "called", red_inspected: true, blue_inspected: false }] } },
  { id: "bracket-07", scene: twoFighters({ phase: "CALLED", blue_inspected: 1 }), request: seeBracket(), status: 200, body: { matches: [{ phase: "called", red_inspected: false, blue_inspected: true }] } },
];
