import { type Case, athlete, category, detail, enrolled, registration, scene, start, withTournament } from "./scene.ts";

const CLEARED = "CLEARED";
const OUT = "DISQUALIFIED";
const pair: [number, string][] = [[1, CLEARED], [2, CLEARED]];
const unweighed = enrolled([[1, "PENDING"], [2, "FAILED_FIRST"]]);
const WITHOUT_CHANGES = { 1: { weigh_in_status: "PENDING" }, 2: { weigh_in_status: "FAILED_FIRST" } };
const FROM_WEIGH_IN = detail("El torneo solo se inicia desde el pesaje");
const people = (perCategory: number[]) => {
  const categoryOf = perCategory.flatMap((count, index) => Array<number>(count).fill(index + 1));
  return { athletes: categoryOf.map((_, index) => athlete(index + 1, (index % 3) + 1)), registrations: categoryOf.map((category_id, index) => registration(index + 1, { category_id })) };
};

export const starting: Case[] = [
  { id: "start-01", scene: scene(), request: start("admin", 99), status: 404, body: detail("Torneo no encontrado") },
  { id: "start-02", scene: scene(), request: start(), status: 409, body: detail("El torneo ya empezó") },
  { id: "start-03", scene: scene({}, "FINISHED"), request: start(), status: 409, body: detail("El torneo ya empezó") },
  { id: "start-04", scene: scene({}, "DRAFT"), request: start(), status: 409, body: FROM_WEIGH_IN },
  { id: "start-05", scene: withTournament({ registration_deadline: "2026-11-15 14:00:00.001000" }, enrolled(pair)), request: start(), status: 409, body: FROM_WEIGH_IN },
  { id: "start-06", scene: withTournament({ registration_deadline: "2026-11-15 14:00:00.000000" }, enrolled(pair)), request: start(), status: 200, body: { id: 1, status: "in_progress", registration_deadline: "2026-11-15T14:00:00Z", not_weighed_in: [] }, after: { tournaments: { 1: { status: "IN_PROGRESS" } } } },
  { id: "start-07", scene: enrolled([[1, CLEARED], [2, "PENDING"]]), request: start(), status: 200, body: { not_weighed_in: [{ registration_id: 2, athlete_id: 2, name: "Atleta 2", club: "Águila", category_id: 1, category_name: "Única · Cadete · Masculino · Hasta 40 kg" }] }, after: { registrations: { 1: { weigh_in_status: CLEARED }, 2: { weigh_in_status: "NO_SHOW" } } } },
  { id: "start-08", scene: enrolled([[1, "FAILED_FIRST"], [2, "SECOND_ALLOWED"], [3, OUT]]), request: start(), status: 200, body: { not_weighed_in: [] }, after: { registrations: { 1: { weigh_in_status: OUT }, 2: { weigh_in_status: OUT }, 3: { weigh_in_status: OUT } } } },
  { id: "start-09", scene: enrolled([], { categories: [category(1, { gender: "MALE" }), category(2, { gender: "FEMALE" })], athletes: [athlete(1, 1, "Ñusta"), athlete(2, 1, "Zoe"), athlete(3, 1, "ana"), athlete(4, 1, "Zoe")], registrations: [registration(1, { weigh_in_status: "PENDING" }), registration(2, { weigh_in_status: "PENDING" }), registration(3, { weigh_in_status: "PENDING", category_id: 2 }), registration(4, { weigh_in_status: "PENDING" })] }), request: start(), status: 200, body: { not_weighed_in: [{ registration_id: 3 }, { registration_id: 2 }, { registration_id: 4 }, { registration_id: 1 }] } },
  { id: "start-10", scene: enrolled([[1, CLEARED]]), request: start(), status: 200, firstRound: [], laterRounds: [] },
  { id: "start-11", scene: enrolled(pair, { categories: [category(1, { discipline: "POOMSAE" })] }), request: start(), status: 200, firstRound: [], laterRounds: [] },
  { id: "start-12", scene: enrolled(pair, { categories: [category(1, { age_division_id: 1, grade_group_id: null })] }), request: start(), status: 200, firstRound: [], laterRounds: [] },
  { id: "start-13", scene: enrolled([], { categories: [category(1), category(2, { area_id: 1 }), category(3)], ...people([2, 4, 2]) }), request: start(), status: 200, after: { categories: { 1: { area_id: 2 }, 2: { area_id: 1 }, 3: { area_id: 2 } } } },
  { id: "start-14", scene: enrolled([], { categories: [category(1), category(2), category(3)], ...people([2, 4, 4]) }), request: start(), status: 200, after: { categories: { 1: { area_id: 1 }, 2: { area_id: 1 }, 3: { area_id: 2 } }, matches: { 2: { area_id: 1, queue_position: 2 }, 3: { queue_position: 3 }, 4: { queue_position: 4 }, 1: { area_id: 1, queue_position: 1 }, 5: { area_id: 2, queue_position: 1 } } } },
  { id: "start-15", scene: enrolled([[1, CLEARED], [2, OUT]]), request: start(), status: 200, after: { categories: { 1: { area_id: null } }, matches: { 1: { area_id: null, queue_position: null } } } },
  { id: "start-16", scene: enrolled([], { categories: [category(1, { area_id: 1 }), category(2, { area_id: 1 })], ...people([4, 4]) }), request: start(), status: 200, after: { matches: { 1: { queue_position: 1 }, 2: { queue_position: 2 }, 4: { queue_position: 3 }, 5: { queue_position: 4 }, 3: { queue_position: 5 }, 6: { queue_position: 6 } } } },
  { id: "start-17", scene: withTournament({ registration_deadline: "2026-11-15 14:00:00.001000" }, unweighed), request: start(), status: 409, body: FROM_WEIGH_IN, after: { tournaments: { 1: { status: "REGISTRATION_OPEN" } }, registrations: WITHOUT_CHANGES } },
  { id: "start-18", scene: withTournament({ status: "IN_PROGRESS" }, unweighed), request: start(), status: 409, body: detail("El torneo ya empezó"), after: { registrations: WITHOUT_CHANGES } },

  { id: "draw-01", scene: enrolled(pair), request: start(), status: 200, firstRound: ["PENDING"], laterRounds: [], after: { brackets: { 1: { size: 2, category_id: 1, tournament_id: 1, name: null, generated_at: "2026-11-15 14:00:00.000000" } }, matches: { 1: { next_match_id: null, winner_id: null } } } },
  { id: "draw-02", scene: enrolled([[1, CLEARED], [2, OUT]]), request: start(), status: 200, firstRound: ["WALKOVER"], laterRounds: [], after: { matches: { 1: { winner_id: 1, finished_at: null, win_method: null, forfeited_athlete_id: null } } }, repeat: 5 },
  { id: "draw-03", scene: enrolled([[1, OUT], [2, "PENDING"]]), request: start(), status: 200, firstRound: ["NO_CONTEST"], laterRounds: [], after: { matches: { 1: { winner_id: null } } } },
  { id: "draw-04", scene: enrolled([[1, CLEARED], [2, CLEARED], [3, CLEARED]]), request: start(), status: 200, firstRound: ["BYE", "PENDING"], laterRounds: ["PENDING"], after: { matches: { 1: { athlete_blue_id: null, next_match_id: 3 }, 2: { next_match_id: 3 } } }, repeat: 5 },
  { id: "draw-05", scene: enrolled([1, 2, 3, 1, 2].map((club) => [club, CLEARED])), request: start(), status: 200, firstRound: ["BYE", "PENDING", "BYE", "BYE"], laterRounds: ["PENDING", "PENDING", "PENDING"], repeat: 5 },
  { id: "draw-06", scene: enrolled([[1, CLEARED], [2, CLEARED], [3, OUT]]), request: start(), status: 200, firstRound: ["BYE", "WALKOVER"], laterRounds: ["PENDING"], repeat: 10 },
  { id: "draw-07", scene: enrolled([[1, CLEARED], [2, OUT], [3, OUT]]), request: start(), status: 200, firstRound: ["BYE", "NO_CONTEST"], laterRounds: ["WALKOVER"], after: { matches: { 1: { athlete_red_id: 1, winner_id: 1 }, 3: { athlete_red_id: 1, winner_id: 1 } } }, repeat: 10 },
  { id: "draw-08", scene: enrolled([[1, OUT], [2, OUT], [3, OUT]]), request: start(), status: 200, firstRound: ["NO_CONTEST", "NO_CONTEST"], laterRounds: ["NO_CONTEST"], after: { matches: { 3: { athlete_red_id: null, athlete_blue_id: null, winner_id: null } } } },
  { id: "draw-09", scene: enrolled([[1, CLEARED], [1, CLEARED], [2, CLEARED], [2, CLEARED]]), request: start(), status: 200, firstRound: ["PENDING", "PENDING"], laterRounds: ["PENDING"], repeat: 20 },
  { id: "draw-10", scene: enrolled([[1, CLEARED], [1, CLEARED], [1, CLEARED], [2, CLEARED]]), request: start(), status: 200, firstRound: ["PENDING", "PENDING"], laterRounds: ["PENDING"], repeat: 5 },
  { id: "draw-11", scene: enrolled([[1, CLEARED], [1, CLEARED], [2, CLEARED]]), request: start(), status: 200, firstRound: ["BYE", "PENDING"], laterRounds: ["PENDING"], repeat: 20 },
  { id: "draw-12", scene: enrolled([[1, CLEARED], [1, CLEARED], [2, CLEARED], [3, OUT]]), request: start(), status: 200, repeat: 40 },
  { id: "draw-13", scene: enrolled([[1, CLEARED], [1, CLEARED], [2, CLEARED], [3, CLEARED]]), request: start(), status: 200, firstRound: ["PENDING", "PENDING"], laterRounds: ["PENDING"], repeat: 40 },
  { id: "draw-14", scene: enrolled([[1, CLEARED], [1, OUT], [2, OUT], [2, OUT], [3, OUT]]), request: start(), status: 200, after: { matches: { 7: { status: "WALKOVER", winner_id: 1 } } }, repeat: 10 },
  { id: "draw-15", scene: enrolled([1, 1, 2, 2, 3].map((club) => [club, OUT])), request: start(), status: 200, firstRound: Array(4).fill("NO_CONTEST"), laterRounds: Array(3).fill("NO_CONTEST") },
];
