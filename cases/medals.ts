import { type Case, type Row, athlete, automatic, category, detail, enrolled, fourFighters, points, podiums, ranking, registration, scene, twoFighters, withTournament, withdrawal } from "./scene.ts";

const podium = (gold: number | null, silver: number | null, bronze: number | null, without_fight = false) => [
  { category_id: 1, gold: gold && { id: gold }, silver: silver && { id: silver }, bronze: bronze && { id: bronze }, without_fight },
];
export const poomsae = category(1, { discipline: "POOMSAE", weight_label: "Todos los pesos" });
export const scores = (values: (number | null)[], more: Record<string, Row[]> = {}) =>
  scene({
    categories: [poomsae],
    athletes: values.map((_, index) => athlete(index + 1, (index % 3) + 1)),
    registrations: values.map((_, index) => registration(index + 1, { weigh_in_status: "NOT_REQUIRED" })),
    poomsae_scores: values.flatMap((score, index) => (score === null ? [] : [{ id: index + 1, registration_id: index + 1, score, recorded_by: "table", recorded_at: "2026-11-15 13:00:00.000000" }])),
    ...more,
  });
const alone = (weigh_in_status: string) => scene({ athletes: [athlete(1, 1)], registrations: [registration(1, { weigh_in_status })] });
const noContest = { status: "NO_CONTEST", winner_id: null };
const bye = { status: "BYE", winner_id: 1, athlete_blue_id: null };
export const withoutMinimums = { grade_groups: [{ id: 1, tournament_id: 1, position: 0, name: "Única", from_grade: "KUP_10", poomsae_min_gold: null, poomsae_min_silver: null, poomsae_min_bronze: null }] };
const club = (club_id: number, club_name: string, total: number, counts: object) => ({ club_id, club_name, points: total, gold: 0, silver: 0, bronze: 0, without_fight: 0, festival: 0, ...counts });
const allFought = fourFighters(points(1), points(3), points(3));
const festival = scene({ categories: [category(1, { age_division_id: 1, grade_group_id: null })], athletes: [athlete(1, 1), athlete(2, 2), athlete(3, 3), athlete(4, 1)], registrations: [1, 2, 3, 4].map((id) => registration(id, { weigh_in_status: "NOT_REQUIRED" })) });
const bronzeAndFestival = scores([6], { categories: [poomsae, category(2, { age_division_id: 1, grade_group_id: null })], athletes: [athlete(1, 2), athlete(2, 1)], registrations: [registration(1), registration(2, { category_id: 2 })] });

export const medals: Case[] = [
  { id: "podium-01", scene: scene(), request: podiums(null, 99), status: 404, body: detail("Torneo no encontrado") },
  { id: "podium-02", scene: enrolled([]), request: podiums(), status: 409, body: detail("Los resultados se conocen desde que empieza el torneo") },
  { id: "podium-03", scene: fourFighters(points(1), points(3)), request: podiums(), status: 200, body: podium(null, null, null) },
  { id: "podium-04", scene: fourFighters(points(1), points(3), points(3)), request: podiums(), status: 200, body: [{ category_id: 1, category_name: "Única · Cadete · Masculino · Hasta 40 kg", gold: { id: 3, name: "Atleta 3", club_id: 3, club_name: "aguila" }, silver: { id: 1 }, bronze: { id: 4 }, without_fight: false }] },
  { id: "podium-05", scene: fourFighters(points(1), points(3), withdrawal(3, 1)), request: podiums(), status: 200, body: podium(3, 1, 4) },
  { id: "podium-06", scene: fourFighters(withdrawal(1, 2), points(3), points(1)), request: podiums(), status: 200, body: podium(1, 3, 4) },
  { id: "podium-07", scene: fourFighters(withdrawal(1, 2), withdrawal(3, 4), points(1)), request: podiums(), status: 200, body: podium(1, 3, 2) },
  { id: "podium-08", scene: fourFighters(automatic(1), withdrawal(3, 4), points(1)), request: podiums(), status: 200, body: podium(1, 3, 4) },
  { id: "podium-09", scene: fourFighters(points(1), noContest, automatic(1)), request: podiums(), status: 200, body: podium(1, 2, null) },
  { id: "podium-10", scene: fourFighters(withdrawal(1, 2), noContest, automatic(1)), request: podiums(), status: 200, body: podium(1, 2, null) },
  { id: "podium-11", scene: fourFighters(automatic(1), automatic(3), points(1)), request: podiums(), status: 200, body: podium(1, 3, null) },
  { id: "podium-12", scene: twoFighters(points(2)), request: podiums(), status: 200, body: podium(2, 1, null) },
  { id: "podium-13", scene: twoFighters(automatic(2)), request: podiums(), status: 200, body: podium(2, null, null, true) },
  { id: "podium-14", scene: twoFighters(withdrawal(2, 1)), request: podiums(), status: 200, body: podium(2, 1, null) },
  { id: "podium-15", scene: fourFighters(bye, noContest, automatic(1)), request: podiums(), status: 200, body: podium(1, null, null, true) },
  { id: "podium-16", scene: alone("CLEARED"), request: podiums(), status: 200, body: podium(1, null, null, true) },
  { id: "podium-17", scene: alone("NO_SHOW"), request: podiums(), status: 200, body: podium(null, null, null) },
  { id: "podium-18", scene: scene(), request: podiums(), status: 200, body: podium(null, null, null) },
  { id: "podium-19", scene: scores([7.5, 9, 8.25, 6]), request: podiums(), status: 200, body: podium(2, 3, 1) },
  { id: "podium-20", scene: scores([null, 5]), request: podiums(), status: 200, body: podium(2, null, null) },
  { id: "podium-21", scene: scores([8]), request: podiums(), status: 200, body: podium(1, null, null) },
  { id: "podium-22", scene: scores([7.99]), request: podiums(), status: 200, body: podium(null, 1, null) },
  { id: "podium-23", scene: scores([6]), request: podiums(), status: 200, body: podium(null, null, 1) },
  { id: "podium-24", scene: scores([5.99]), request: podiums(), status: 200, body: podium(null, null, null) },
  { id: "podium-25", scene: scores([1], withoutMinimums), request: podiums(), status: 200, body: podium(1, null, null) },
  { id: "podium-26", scene: scores([null]), request: podiums(), status: 200, body: podium(null, null, null) },
  { id: "podium-27", scene: festival, request: podiums(), status: 200, body: [] },
  { id: "podium-28", scene: { ...scores([8]), categories: [poomsae, category(2)] }, request: podiums(), status: 200, body: [{ category_id: 1, category_name: "Poomsae · Única · Cadete · Masculino" }, { category_id: 2 }] },
  { id: "podium-29", scene: withTournament({ status: "FINISHED" }, allFought), request: podiums(), status: 200, body: podium(3, 1, 4) },

  { id: "ranking-01", scene: scene(), request: ranking(99), status: 404, body: detail("Torneo no encontrado") },
  { id: "ranking-02", scene: enrolled([]), request: ranking(), status: 409, body: detail("Los resultados se conocen desde que empieza el torneo") },
  { id: "ranking-03", scene: withTournament({ points_gold: 10, points_silver: 4, points_bronze: 2 }, fourFighters(points(1), points(3), points(3))), request: ranking(), status: 200, body: [club(3, "aguila", 10, { gold: 1 }), club(1, "Zorros", 6, { silver: 1, bronze: 1 })] },
  { id: "ranking-04", scene: withTournament({ points_without_fight: 5 }, alone("CLEARED")), request: ranking(), status: 200, body: [club(1, "Zorros", 5, { without_fight: 1 })] },
  { id: "ranking-05", scene: twoFighters(automatic(2)), request: ranking(), status: 200, body: [club(2, "Águila", 7, { gold: 1 })] },
  { id: "ranking-06", scene: festival, request: ranking(), status: 200, body: [club(1, "Zorros", 14, { festival: 2 }), club(3, "aguila", 7, { festival: 1 }), club(2, "Águila", 7, { festival: 1 })] },
  { id: "ranking-07", scene: withTournament({ points_festival: 0 }, festival), request: ranking(), status: 200, body: [club(1, "Zorros", 0, { festival: 2 }), club(3, "aguila", 0, { festival: 1 }), club(2, "Águila", 0, { festival: 1 })] },
  { id: "ranking-08", scene: withTournament({ points_gold: 3, points_silver: 3 }, twoFighters(points(2))), request: ranking(), status: 200, body: [club(2, "Águila", 3, { gold: 1 }), club(1, "Zorros", 3, { silver: 1 })] },
  { id: "ranking-09", scene: scores([8]), request: ranking(), status: 200, body: [club(1, "Zorros", 7, { gold: 1 })] },
  { id: "ranking-10", scene: twoFighters(), request: ranking(), status: 200, body: [] },
  { id: "ranking-11", scene: withTournament({ points_silver: 3, points_bronze: 3 }, fourFighters(points(2), points(3), points(3))), request: ranking(), status: 200, body: [club(3, "aguila", 7, { gold: 1 }), club(2, "Águila", 3, { silver: 1 }), club(1, "Zorros", 3, { bronze: 1 })] },
  { id: "ranking-12", scene: withTournament({ points_festival: 1 }, bronzeAndFestival), request: ranking(), status: 200, body: [club(2, "Águila", 1, { bronze: 1 }), club(1, "Zorros", 1, { festival: 1 })] },
  { id: "ranking-13", scene: withTournament({ status: "FINISHED" }, allFought), request: ranking(), status: 200, body: [club(3, "aguila", 7, { gold: 1 }), club(1, "Zorros", 4, { silver: 1, bronze: 1 })] },
  { id: "ranking-14", scene: { ...festival, registrations: [registration(1, { weigh_in_status: "DISQUALIFIED" }), registration(2, { weigh_in_status: "NO_SHOW" })] }, request: ranking(), status: 200, body: [club(1, "Zorros", 7, { festival: 1 }), club(2, "Águila", 7, { festival: 1 })] },
];
