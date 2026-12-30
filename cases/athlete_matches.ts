import { area, CALLED, EXHIBITION, FOREIGN_AREA, FOREIGN_CATEGORY, hall, inCombat, OTHER_TOURNAMENT, pending, queued, READY } from "./areas.ts";
import { PRIVATE } from "./athletes.ts";
import { SECRET_ATHLETE } from "./calls.ts";
import { badPathId, EXPIRED, NO_ATHLETE, NO_CLUB, NO_TOURNAMENT, problems } from "./errors.ts";
import { seeAthleteMatches, seeClubMatches } from "./requests.ts";
import { athlete, automatic, bracket, type Case, match, points, registration, round, type Row, type Scene, tournament, withdrawal } from "./scene.ts";

const STARTING = { tournaments: [tournament(1, "IN_PROGRESS", { matches_start_at: "2026-11-15 13:00:00.000000" }), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")] };
const NO_AREA_YET: Row = { area_id: null, queue_position: null };
const FOREIGN_BRACKET = 9;
const FOREIGN_EXHIBITION = 10;
const four = [athlete(1, 1), athlete(2, 2), athlete(3, 1), athlete(4, 3)];
const between = (id: number, red: number | null, blue: number | null, area_id: number | null, queue_position: number | null, values: Row = {}): Row => queued(id, 1, area_id, queue_position, { athlete_red_id: red, athlete_blue_id: blue, ...values });
const people = (matches: Row[], more: Scene = {}, status?: string) => hall(matches, { athletes: four, ...more }, status);
const ids = (...matchIds: number[]) => matchIds.map((id) => ({ id }));
const shown = (id: string, scene: Scene, body: object[], request = seeAthleteMatches()): Case => ({ id, scene, request, status: 200, body });
const missing = (id: string, scene: Scene, body: object, request: Case["request"]): Case => ({ id, scene, request, status: 404, body });
const inTwoTournaments = (matches: Row[]) =>
  people([...matches, between(9, 1, 3, FOREIGN_AREA, 1, { bracket_id: FOREIGN_BRACKET }), between(10, 1, 3, null, null, { bracket_id: FOREIGN_EXHIBITION })], { brackets: [bracket(8), bracket(2, { id: FOREIGN_BRACKET, category_id: FOREIGN_CATEGORY, tournament_id: OTHER_TOURNAMENT }), bracket(2, { id: FOREIGN_EXHIBITION, category_id: null, tournament_id: OTHER_TOURNAMENT, name: "Exhibición 1" })] });

const ofAthlete: Case[] = [
  {
    id: "mymatch-01",
    scene: hall([queued(1, 1, 2, 2, { ...READY, next_match_id: 7 }), queued(2, 2, 1, 1, { ...points(1), finished_at: "2026-11-15 13:07:00.500000", result_recorded_by: "table" }), queued(3, 3, 2, 1), match(7, 2, 0, null, null, NO_AREA_YET)], { ...STARTING, areas: [area(1), area(2, { name: "Tatami sur", color: "#43a047" }), area(FOREIGN_AREA, { tournament_id: OTHER_TOURNAMENT })], athletes: [athlete(1, 1), athlete(2, 2)], round_scores: [round(1, 2, 2, 5, 3, 1), round(2, 2, 1, 4, 3, 1)] }),
    request: seeAthleteMatches(), status: 200, absent: ["recorded_by"],
    body: [
      {
        id: 2, bracket_id: 2, category_id: 2, bracket_name: "Única · Cadete · Masculino · Hasta 40 kg", bracket_rounds: 3, rounds_to_win: 2, round_number: 1, slot: 2,
        athlete_red_id: 1, athlete_red_name: "Atleta 1", athlete_red_club_name: "Zorros", athlete_red_disqualified: false, athlete_blue_id: 2, athlete_blue_name: "Atleta 2", athlete_blue_club_name: "Águila", athlete_blue_disqualified: false,
        winner_id: 1, winner_name: "Atleta 1", next_match_id: null, forfeited_athlete_id: null, status: "finished", in_combat: false, phase: null, red_inspected: false, blue_inspected: false,
        round_scores: [{ id: 2, match_id: 2, round_number: 1, red_points: 4, blue_points: 3, round_winner_id: 1 }, { id: 1, match_id: 2, round_number: 2, red_points: 5, blue_points: 3, round_winner_id: 1 }],
        finished_at: "2026-11-15T13:07:00.500000Z", win_method: "points", area_id: 1, area_name: "Área 1", area_color: "#1E88E5", queue_position: 1, estimated_start_at: null,
      },
      { id: 3, bracket_id: 3, area_id: 2, queue_position: 1, estimated_start_at: "2026-11-15T13:00:00Z" },
      { id: 1, bracket_id: 1, category_id: 1, next_match_id: 7, status: "pending", phase: "ready", red_inspected: true, blue_inspected: true, area_id: 2, area_name: "Tatami sur", area_color: "#43a047", queue_position: 2, estimated_start_at: "2026-11-15T13:10:00Z" },
    ],
  },
  shown("mymatch-02", people([between(1, 1, 2, 1, 1), between(2, 3, 1, 1, 2), between(3, 2, 3, 1, 3)]), ids(1, 2)),
  shown("mymatch-03", people([between(1, 1, 2, null, null, { round_number: 2, slot: 0 }), between(2, 1, 2, null, null), between(3, 1, 2, null, null), between(4, 1, 2, 2, 1), between(5, 1, 2, 1, 5), between(6, 1, 2, 1, 2)]), ids(6, 5, 4, 2, 3, 1)),
  shown("mymatch-04", people([between(1, 1, null, null, null, { status: "BYE", winner_id: 1 }), between(2, 1, 2, null, null, { ...automatic(1), slot: 5 })]), [{ id: 2, status: "walkover", area_id: null, area_name: null, area_color: null, queue_position: null, estimated_start_at: null, phase: null }]),
  shown("mymatch-05", people([between(1, 1, 2, null, null, { status: "NO_CONTEST" }), between(2, 1, 2, 1, 1, withdrawal(2, 1))]), [{ id: 2, status: "walkover", forfeited_athlete_id: 1 }, { id: 1, status: "no_contest", winner_id: null }]),
  shown("mymatch-06", people(pending(1, [1, 1], [2, EXHIBITION])), [{ id: 1, category_id: 1 }, { id: 2, category_id: null, bracket_name: "Exhibición 1", rounds_to_win: 2, bracket_rounds: 1 }]),
  shown("mymatch-07", inTwoTournaments([between(1, 1, 2, 1, 1)]), ids(1)),
  shown("mymatch-08", inTwoTournaments([between(1, 1, 2, 1, 1)]), ids(9, 10), seeAthleteMatches(1, null, OTHER_TOURNAMENT)),
  shown("mymatch-09", people([], { registrations: [registration(1)] }, "REGISTRATION_OPEN"), []),
  shown("mymatch-10", people(pending(1, [1, 1])), [], seeAthleteMatches(4)),
  shown("mymatch-11", people([between(1, 2, 3, 1, 1), between(2, 2, 3, 1, 2, points(2)), between(3, 1, 2, 1, 3), between(4, 2, 3, 1, 4), between(5, 1, 3, 1, 5)], { ...STARTING, round_scores: inCombat(1) }), [{ id: 3, estimated_start_at: "2026-11-15T13:40:00Z" }, { id: 5, estimated_start_at: "2026-11-15T14:00:00Z" }]),
  shown("mymatch-12", people([between(1, 1, 2, 1, 1), between(2, 1, 2, null, null)]), [{ id: 1, area_name: "Área 1", estimated_start_at: null }, { id: 2, status: "pending", area_name: null, estimated_start_at: null }]),
  shown("mymatch-13", people([between(1, 1, 2, null, null)], STARTING), [{ id: 1, status: "pending", area_id: null, area_name: null, area_color: null, estimated_start_at: null }]),
  shown("mymatch-14", people([between(1, 1, 2, 1, 1, points(2))], {}, "FINISHED"), [{ id: 1, winner_id: 2, winner_name: "Atleta 2" }]),
  shown("mymatch-15", people([between(1, 1, 2, 1, 1), between(2, 1, 2, 1, 2, { bracket_id: 2 })], { registrations: [registration(1, { weigh_in_status: "DISQUALIFIED" }), registration(2, { athlete_id: 1, category_id: 2 }), registration(3, { athlete_id: 2, category_id: 2, weigh_in_status: "NO_SHOW" })] }), [{ id: 1, athlete_red_disqualified: true, athlete_blue_disqualified: false }, { id: 2, athlete_red_disqualified: false, athlete_blue_disqualified: true }]),
  shown("mymatch-16", people([between(1, null, 1, 1, 1, { round_number: 2, slot: 0 })]), [{ id: 1, athlete_red_id: null, athlete_red_name: null, athlete_red_club_name: null, athlete_blue_name: "Atleta 1", athlete_blue_club_name: "Zorros" }]),
  shown("mymatch-17", people([between(1, 1, 2, 1, 1, CALLED)], { round_scores: inCombat(1) }), [{ in_combat: true, phase: "called", round_scores: [{ round_number: 1 }] }]),
  missing("mymatch-18", people([]), NO_TOURNAMENT, seeAthleteMatches(1, null, 99)),
  missing("mymatch-19", people([]), NO_ATHLETE, seeAthleteMatches(99)),
  missing("mymatch-20", people([]), NO_TOURNAMENT, seeAthleteMatches(99, null, 99)),
  missing("mymatch-21", people([], {}, "DRAFT"), NO_TOURNAMENT, seeAthleteMatches()),
  missing("mymatch-22", people([], {}, "DRAFT"), NO_TOURNAMENT, seeAthleteMatches(99, "table")),
  shown("mymatch-23", people([], {}, "DRAFT"), [], seeAthleteMatches(1, "chief")),
  { id: "mymatch-24", scene: people([]), request: seeAthleteMatches(1, "expired"), status: 401, body: EXPIRED },
  { id: "mymatch-25", scene: people([]), request: seeAthleteMatches("abc", null, "x"), status: 422, body: problems(badPathId("tournament_id", "x"), badPathId("athlete_id", "abc")) },
  { ...shown("mymatch-26", hall(pending(1, [1, 1]), { athletes: [SECRET_ATHLETE, athlete(2, 2)] }), [{ athlete_red_name: "Atleta 1" }]), absent: PRIVATE },
  shown("mymatch-27", people([between(1, 1, 2, 1, 5, { round_number: 2, slot: 0 }), between(2, 1, 2, 1, 5), between(3, 1, 2, 1, 5)]), ids(2, 3, 1)),
];

const ofClub: Case[] = [
  {
    ...shown("clubmatch-01", people([between(1, 1, 3, 2, 1), between(2, 4, 2, 1, 1), between(3, 2, 3, 1, 2), between(4, 1, 4, 1, 3)], STARTING), [
      { id: 3, athlete_red_club_name: "Águila", athlete_blue_club_name: "Zorros", area_name: "Área 1", bracket_name: "Única · Cadete · Masculino · Hasta 40 kg", estimated_start_at: "2026-11-15T13:10:00Z" },
      { id: 4, athlete_red_club_name: "Zorros", athlete_blue_club_name: "aguila", estimated_start_at: "2026-11-15T13:20:00Z" },
      { id: 1, athlete_red_club_name: "Zorros", athlete_blue_club_name: "Zorros", area_name: "Área 2", estimated_start_at: "2026-11-15T13:00:00Z" },
    ], seeClubMatches()), absent: ["recorded_by"],
  },
  shown("clubmatch-02", people([between(1, 1, null, null, null, { status: "BYE", winner_id: 1 }), between(2, 1, 2, null, null, { ...automatic(2), slot: 5 }), between(3, 3, 2, 1, 1, points(3)), between(4, 1, 2, 1, 2, { bracket_id: EXHIBITION })]), [{ id: 3, status: "finished" }, { id: 4, bracket_name: "Exhibición 1" }, { id: 2, status: "walkover" }], seeClubMatches()),
  shown("clubmatch-03", inTwoTournaments([between(1, 1, 2, 1, 1)]), ids(1), seeClubMatches()),
  shown("clubmatch-04", people(pending(1, [1, 1])), [], seeClubMatches(3)),
  shown("clubmatch-05", people([], { athletes: [athlete(1, 1)] }), [], seeClubMatches(2)),
  missing("clubmatch-06", people([]), NO_TOURNAMENT, seeClubMatches(1, null, 99)),
  missing("clubmatch-07", people([]), NO_CLUB, seeClubMatches(99)),
  missing("clubmatch-08", people([]), NO_TOURNAMENT, seeClubMatches(99, null, 99)),
  missing("clubmatch-09", people([], {}, "DRAFT"), NO_TOURNAMENT, seeClubMatches()),
  shown("clubmatch-10", people([], {}, "DRAFT"), [], seeClubMatches(1, "admin")),
  { id: "clubmatch-11", scene: people([]), request: seeClubMatches(1, "garbage"), status: 401 },
  { id: "clubmatch-12", scene: people([]), request: seeClubMatches("abc", null, "x"), status: 422, body: problems(badPathId("tournament_id", "x"), badPathId("club_id", "abc")) },
  { ...shown("clubmatch-13", hall(pending(1, [1, 1]), { athletes: [SECRET_ATHLETE, athlete(2, 2)] }), [{ athlete_red_name: "Atleta 1" }], seeClubMatches()), absent: PRIVATE },
  shown("clubmatch-14", people([between(1, 1, 2, null, null, { round_number: 2, slot: 0 }), between(2, 3, 2, null, null), between(3, 1, 2, 2, 1), between(4, 3, 2, 1, 5), between(5, 2, 1, 1, 2)]), ids(5, 4, 3, 2, 1), seeClubMatches()),
  shown("clubmatch-15", people([between(1, 1, 2, 1, 1, points(1))], {}, "FINISHED"), ids(1), seeClubMatches()),
  missing("clubmatch-16", people([], {}, "DRAFT"), NO_TOURNAMENT, seeClubMatches(1, "table")),
];

export const athleteMatches = [...ofAthlete, ...ofClub];
