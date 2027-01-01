import { refusedTo } from "./areas.ts";
import { NEXT_WEEK } from "./athlete_update.ts";
import { PRIVATE } from "./athletes.ts";
import { SECRET_ATHLETE } from "./calls.ts";
import { badPathId, NO_CATEGORY, NO_REGISTRATION, NO_TOURNAMENT, problems } from "./errors.ts";
import { scores, withoutMinimums } from "./medals.ts";
import { AWARDS, STAFF } from "./registrations.ts";
import { deliverAward, listAwards, seeScoresheet, undeliverAward } from "./requests.ts";
import { athlete, automatic, bracket, type Case, category, detail, fourFighters, loadRound, match, NOW_SHOWN, NOW_STORED, points, registration, type Request, round, type Row, type Scene, scene, twoFighters, withdrawal, withTournament } from "./scene.ts";

const NOT_STARTED = detail("Los resultados se conocen desde que empieza el torneo");
const WITHOUT_PLACE = detail("Todavía no tiene lugar: sigue compitiendo o quedó descalificado en el pesaje");
const FULL_NAME = "Única · Cadete · Masculino · Hasta 40 kg";
const NO_CONTEST: Row = { status: "NO_CONTEST", winner_id: null };
const NOTHING_DELIVERED = { award_delivered: false, award_delivered_at: null, award_delivered_by: null };
const DELIVERED: Row = { award_delivered_at: "2026-11-15 13:45:00.250000", award_delivered_by: "premios" };
const DELIVERED_SHOWN = { award_delivered: true, award_delivered_at: "2026-11-15T13:45:00.250000Z", award_delivered_by: "premios" };

const staffed = (base: Scene): Scene => ({ ...base, ...STAFF });
const four = (first: Row = {}, second: Row = {}, final: Row = {}, more: Scene = {}) => staffed(fourFighters(first, second, final, more));
const states = (...weighIns: string[]): Scene => ({ registrations: weighIns.map((weigh_in_status, index) => registration(index + 1, { weigh_in_status })) });
const at = (status: string, base: Scene) => withTournament({ status }, base);
const alone = (values: Row = {}) => staffed(scene({ athletes: [athlete(1, 1)], registrations: [registration(1, values)] }));
const FESTIVAL_CATEGORY = category(1, { age_division_id: 1, grade_group_id: null });
const festival = () => staffed(scene({ categories: [FESTIVAL_CATEGORY], athletes: [athlete(1, 1), athlete(2, 2)], registrations: [1, 2].map((id) => registration(id, { weigh_in_status: "NOT_REQUIRED" })) }));
const scored = (...values: (number | null)[]) => staffed(scores(values));
const belowMinimumDelivered = () => staffed(scores([5.99], { registrations: [registration(1, { weigh_in_status: "NOT_REQUIRED", ...DELIVERED })] }));
const absentInPoomsae = () => staffed(scores([null, 8], { registrations: [registration(1, { poomsae_absence: "NO_SHOW" }), registration(2)] }));
const allFought = (more: Scene = {}) => four(points(1), points(3), points(3), more);
const place = (registration_id: number, from: number | null, to = from) => ({ registration_id, place_min: from, place_max: to });
const placed = (id: string, base: Scene, ...body: object[]): Case => ({ id, scene: base, request: listAwards(), status: 200, body });

function largeBracket(size: number, roundsFought: number): Scene {
  const everyone = Array.from({ length: size }, (_, index) => index + 1);
  const matches: Row[] = [];
  for (let sides: (number | null)[] = everyone, number = 1; sides.length > 1; number++) {
    const isFought = number <= roundsFought;
    const firstId = matches.length + 1;
    const count = sides.length / 2;
    for (let slot = 0; slot < count; slot++) {
      const [red, blue] = [sides[slot * 2]!, sides[slot * 2 + 1]!];
      matches.push(match(firstId + slot, number, slot, red, blue, { ...(isFought ? points(red) : {}), next_match_id: count === 1 ? null : firstId + count + Math.floor(slot / 2) }));
    }
    sides = sides.flatMap((id, index) => (index % 2 ? [] : [isFought ? id : null]));
  }
  return staffed(scene({ athletes: everyone.map((id) => athlete(id, 1)), registrations: everyone.map((id) => registration(id)), brackets: [bracket(size)], matches }));
}

const listing: Case[] = [
  placed(
    "awards-01", allFought({ registrations: [registration(1), registration(2), registration(3, DELIVERED), registration(4)] }),
    { registration_id: 3, athlete_id: 3, athlete_name: "Atleta 3", club_name: "aguila", category_id: 1, category_name: FULL_NAME, place_min: 1, place_max: 1, ...DELIVERED_SHOWN },
    { registration_id: 1, athlete_id: 1, athlete_name: "Atleta 1", club_name: "Zorros", place_min: 2, place_max: 2, ...NOTHING_DELIVERED },
    place(4, 3), place(2, 4),
  ),
  placed("awards-02", four(points(1), points(3)), place(2, 3, 4), place(4, 3, 4), place(1, null), place(3, null)),
  placed("awards-03", four(points(2)), place(1, 3, 4), place(2, null), place(3, null), place(4, null)),
  placed("awards-04", four(), place(1, null), place(2, null), place(3, null), place(4, null)),
  placed("awards-05", largeBracket(8, 1), ...[2, 4, 6, 8].map((id) => place(id, 5, 8)), ...[1, 3, 5, 7].map((id) => place(id, null))),
  placed("awards-06", largeBracket(8, 3), place(1, 1), place(5, 2), place(3, 3), place(7, 4), ...[2, 4, 6, 8].map((id) => place(id, 5, 8))),
  placed("awards-07", largeBracket(16, 4), place(1, 1), place(9, 2), place(5, 3), place(13, 4), ...[3, 7, 11, 15].map((id) => place(id, 5, 8)), ...[2, 4, 6, 8, 10, 12, 14, 16].map((id) => place(id, 9, 16))),
  placed("awards-08", four(withdrawal(1, 2), withdrawal(3, 4), points(1)), place(1, 1), place(3, 2), place(2, 3), place(4, 4)),
  placed("awards-09", four(withdrawal(1, 2), points(3)), place(2, 3, 4), place(4, 3, 4), place(1, null), place(3, null)),
  placed("awards-10", four(points(1), points(3), withdrawal(3, 1)), place(3, 1), place(1, 2), place(4, 3), place(2, 4)),
  placed("awards-11", four(points(1), NO_CONTEST, automatic(1), states("CLEARED", "CLEARED", "DISQUALIFIED", "NO_SHOW")), place(1, 1), place(2, 2), place(3, null), place(4, null)),
  placed("awards-12", four(automatic(1), points(3), {}, states("CLEARED", "DISQUALIFIED", "CLEARED", "CLEARED")), place(4, 3, 4), place(1, null), place(2, null), place(3, null)),
  placed("awards-13", four(automatic(1), points(3), points(1), states("CLEARED", "NO_SHOW", "CLEARED", "CLEARED")), place(1, 1), place(3, 2), place(4, 3), place(2, null)),
  placed("awards-14", staffed(twoFighters(points(2))), place(2, 1), place(1, 2)),
  placed("awards-15", staffed(twoFighters(NO_CONTEST, states("NO_SHOW", "DISQUALIFIED"))), place(1, null), place(2, null)),
  placed("awards-16", alone(), place(1, 1)),
  placed("awards-17", alone({ weigh_in_status: "NO_SHOW" }), place(1, null)),
  placed("awards-18", festival(), place(1, null), place(2, null)),
  placed("awards-19", scored(7.5, 9, null, 8.25, 6, 5), place(2, 1), place(4, 2), place(1, 3), place(5, 4), place(6, 5), place(3, null)),
  placed("awards-20", scored(8), place(1, 1)),
  placed("awards-21", scored(7.99), place(1, 2)),
  placed("awards-22", scored(6), place(1, 3)),
  placed("awards-23", scored(5.99), place(1, null)),
  placed("awards-24", absentInPoomsae(), place(2, 1), place(1, null)),
  placed(
    "awards-25",
    allFought({
      categories: [category(1), category(2, { gender: "FEMALE" }), category(3, { discipline: "POOMSAE" })],
      athletes: [1, 2, 3, 4, 5, 6].map((id) => athlete(id, 1)),
      registrations: [registration(1, { category_id: 3 }), ...[2, 3, 4, 5].map((id) => registration(id, { athlete_id: id - 1 })), registration(6, { category_id: 2 })],
      brackets: [bracket(4), bracket(2, { id: 2, category_id: null, name: "Exhibición 1" })],
    }),
    { ...place(4, 1), category_id: 1 }, place(2, 2), place(5, 3), place(3, 4), { ...place(6, 1), category_id: 2 }, { ...place(1, null), category_id: 3 },
  ),
  placed("awards-26", staffed(scene({ categories: [category(1), category(2, { gender: "FEMALE" })] }))),
  placed("awards-27", at("FINISHED", staffed(twoFighters(points(1)))), place(1, 1), place(2, 2)),
  { id: "awards-28", scene: at("WEIGH_IN", alone()), request: listAwards(), status: 409, body: NOT_STARTED },
  { id: "awards-29", scene: withTournament({ status: "REGISTRATION_OPEN", registration_deadline: NEXT_WEEK }, alone()), request: listAwards(), status: 409, body: NOT_STARTED },
  { id: "awards-30", scene: at("DRAFT", alone()), request: listAwards(), status: 409, body: NOT_STARTED },
  { id: "awards-31", scene: alone(), request: listAwards(99), status: 404, body: NO_TOURNAMENT },
  { id: "awards-32", scene: alone(), request: listAwards("abc"), status: 422, body: problems(badPathId("tournament_id", "abc")) },
  refusedTo("awards-33", alone(), listAwards(1, "table"), {}),
  refusedTo("awards-34", alone(), listAwards(1, null), {}),
  { id: "awards-35", scene: alone(), request: listAwards(1, "chief"), status: 200, body: [place(1, 1)] },
  { id: "awards-36", scene: { ...alone(), athletes: [SECRET_ATHLETE] }, request: listAwards(), status: 200, body: [{ registration_id: 1 }], absent: PRIVATE },
  placed(
    "awards-37",
    four(points(1), points(3), {}, {
      brackets: [bracket(4), bracket(2, { id: 2, category_id: null, name: "Exhibición 1" })],
      matches: [match(1, 1, 0, 1, 2, { next_match_id: 3, ...points(1) }), match(2, 1, 1, 3, 4, { next_match_id: 3, ...points(3) }), match(3, 2, 0, 1, 3), match(4, 1, 0, 3, 1, { bracket_id: 2, ...points(3) })],
    }),
    place(2, 3, 4), place(4, 3, 4), place(1, null), place(3, null),
  ),
  placed("awards-38", staffed(scores([1], withoutMinimums)), place(1, 1)),
  placed("awards-39", scored(5.99, null), place(1, 1), place(2, null)),
];

const undelivered = (id = 1) => ({ registrations: { [id]: { award_delivered_at: null, award_delivered_by: null } } });
const keptAsDelivered = { registrations: { 1: DELIVERED } };
const delivers = (id: string, base: Scene, registrationId: number, body: object, who = AWARDS): Case => ({
  id, scene: base, request: deliverAward(registrationId, who), status: 200,
  body: { ...body, registration_id: registrationId, award_delivered: true, award_delivered_at: NOW_SHOWN, award_delivered_by: who.replace("team:", "") },
  after: { registrations: { [registrationId]: { award_delivered_at: NOW_STORED, award_delivered_by: who.replace("team:", "") } } },
});
const refuses = (id: string, base: Scene, request: Request, status: number, body: object, after: Case["after"] = undelivered()): Case => ({ id, scene: base, request, status, body, after });

const delivering: Case[] = [
  { ...delivers("deliver-01", allFought(), 3, { athlete_id: 3, athlete_name: "Atleta 3", club_name: "aguila", category_id: 1, category_name: FULL_NAME, place_min: 1, place_max: 1 }), before: [deliverAward(1)] },
  { id: "deliver-02", scene: alone(DELIVERED), request: deliverAward(1, "chief"), status: 200, body: { ...place(1, 1), ...DELIVERED_SHOWN }, after: keptAsDelivered },
  refuses("deliver-03", four(points(1)), deliverAward(1), 409, WITHOUT_PLACE),
  delivers("deliver-04", four(points(1)), 2, place(2, 3, 4)),
  refuses("deliver-05", four(automatic(1), points(3), points(1), states("CLEARED", "DISQUALIFIED", "CLEARED", "CLEARED")), deliverAward(2), 409, WITHOUT_PLACE, undelivered(2)),
  delivers("deliver-06", festival(), 2, place(2, null)),
  delivers("deliver-07", scored(7, 9, 8, 6), 4, place(4, 4)),
  refuses("deliver-08", scored(null, 9), deliverAward(1), 409, WITHOUT_PLACE),
  refuses("deliver-09", absentInPoomsae(), deliverAward(1), 409, detail("Está marcado ausente en poomsae: no tiene lugar")),
  { id: "deliver-10", scene: four({}, {}, {}, { registrations: [registration(1, DELIVERED), ...[2, 3, 4].map((id) => registration(id))] }), request: deliverAward(1), status: 200, body: { ...place(1, null), ...DELIVERED_SHOWN }, after: keptAsDelivered },
  delivers("deliver-11", at("FINISHED", alone()), 1, place(1, 1)),
  refuses("deliver-12", at("WEIGH_IN", alone()), deliverAward(1), 409, NOT_STARTED),
  refuses("deliver-13", alone(), deliverAward(99), 404, NO_REGISTRATION),
  refuses("deliver-14", alone(), deliverAward("abc"), 422, problems(badPathId("registration_id", "abc"))),
  refusedTo("deliver-15", alone(), deliverAward(1, "table"), undelivered()),
  refusedTo("deliver-16", alone(), deliverAward(1, null), undelivered()),
  delivers("deliver-17", alone(), 1, place(1, 1), "chief"),
  { id: "deliver-18", scene: alone(DELIVERED), before: [undeliverAward()], request: deliverAward(1, "chief"), status: 200, body: { award_delivered_at: NOW_SHOWN, award_delivered_by: "chief" } },
  { id: "deliver-19", scene: staffed(twoFighters({}, { round_scores: [round(1, 1, 1, 5, 3, 1)] })), before: [loadRound(1, 2, 5, 3)], request: deliverAward(2), status: 200, body: { ...place(2, 2), award_delivered: true } },
  refuses("deliver-20", at("DRAFT", alone()), deliverAward(), 409, NOT_STARTED),
  refuses("deliver-21", scored(5.99), deliverAward(), 409, detail("No llegó al puntaje mínimo: no tiene lugar")),
  { id: "deliver-22", scene: belowMinimumDelivered(), request: deliverAward(1, "chief"), status: 200, body: { ...place(1, null), ...DELIVERED_SHOWN }, after: keptAsDelivered },
  refuses("deliver-23", scored(null), deliverAward(), 409, WITHOUT_PLACE),
];

const undelivers = (id: string, base: Scene, body: object, request = undeliverAward()): Case => ({ id, scene: base, request, status: 200, body: { registration_id: 1, ...body, ...NOTHING_DELIVERED }, after: undelivered() });

const undelivering: Case[] = [
  undelivers("undeliver-01", alone(DELIVERED), { athlete_id: 1, athlete_name: "Atleta 1", club_name: "Zorros", category_id: 1, category_name: FULL_NAME, place_min: 1, place_max: 1 }),
  undelivers("undeliver-02", alone(), place(1, 1)),
  undelivers("undeliver-03", four({}, {}, {}, { registrations: [registration(1, DELIVERED), ...[2, 3, 4].map((id) => registration(id))] }), place(1, null)),
  undelivers("undeliver-04", at("FINISHED", alone(DELIVERED)), place(1, 1)),
  refuses("undeliver-05", at("WEIGH_IN", alone(DELIVERED)), undeliverAward(), 409, NOT_STARTED, keptAsDelivered),
  refuses("undeliver-06", alone(DELIVERED), undeliverAward(99), 404, NO_REGISTRATION, keptAsDelivered),
  refuses("undeliver-07", alone(DELIVERED), undeliverAward("abc"), 422, problems(badPathId("registration_id", "abc")), keptAsDelivered),
  refusedTo("undeliver-08", alone(DELIVERED), undeliverAward(1, "table"), keptAsDelivered),
  refusedTo("undeliver-09", alone(DELIVERED), undeliverAward(1, null), keptAsDelivered),
  undelivers("undeliver-10", alone(DELIVERED), place(1, 1), undeliverAward(1, "chief")),
  refuses("undeliver-11", at("DRAFT", alone()), undeliverAward(), 409, NOT_STARTED),
  undelivers("undeliver-12", belowMinimumDelivered(), place(1, null)),
];

const printed = (id: string, base: Scene, body: object, more: Partial<Case> = {}): Case => ({ id, scene: base, request: seeScoresheet(), status: 200, body, ...more });
const EMPTY_SHEET = { tournament_name: "Copa 1", tournament_date: "2026-11-15", tournament_location: "El Alto", category_id: 1, category_name: FULL_NAME, area_name: null };

const printing: Case[] = [
  printed(
    "scoresheet-01",
    withTournament({ matches_start_at: "2026-11-15 13:00:00.000000" }, allFought({
      categories: [category(1, { area_id: 2 })], registrations: [registration(1), registration(2), registration(3, DELIVERED), registration(4)],
      round_scores: [round(1, 1, 2, 4, 2, 1), round(2, 1, 1, 5, 3, 1)],
    })),
    {
      ...EMPTY_SHEET, area_name: "Área 2",
      matches: [
        {
          id: 1, bracket_id: 1, category_id: 1, bracket_name: FULL_NAME, bracket_rounds: 2, rounds_to_win: 2, round_number: 1, slot: 0,
          athlete_red_id: 1, athlete_red_name: "Atleta 1", athlete_red_club_name: "Zorros", athlete_red_disqualified: false, athlete_blue_id: 2, athlete_blue_name: "Atleta 2", athlete_blue_club_name: "Águila", athlete_blue_disqualified: false,
          winner_id: 1, winner_name: "Atleta 1", next_match_id: 3, forfeited_athlete_id: null, status: "finished", in_combat: false, phase: null, red_inspected: false, blue_inspected: false,
          round_scores: [{ id: 2, match_id: 1, round_number: 1, red_points: 5, blue_points: 3, round_winner_id: 1 }, { id: 1, round_number: 2 }], finished_at: "2026-11-15T13:30:00Z", win_method: "points",
          area_id: 1, area_name: "Área 1", area_color: "#000000", queue_position: 1, estimated_start_at: null,
        },
        { id: 2, slot: 1, winner_id: 3 }, { id: 3, round_number: 2, winner_id: 3 },
      ],
      places: [{ registration_id: 3, athlete_id: 3, athlete_name: "Atleta 3", club_name: "aguila", category_id: 1, category_name: FULL_NAME, place_min: 1, place_max: 1, ...DELIVERED_SHOWN }, place(1, 2), place(4, 3), place(2, 4)],
    },
    { absent: ["result_recorded_by", '"recorded_by"'] },
  ),
  printed("scoresheet-02", staffed(scene({
    athletes: [1, 2, 3, 4].map((id) => athlete(id, 1)), registrations: [1, 2, 3, 4].map((id) => registration(id)), brackets: [bracket(4)],
    matches: [match(1, 2, 0, null, null), match(2, 1, 1, 3, 4, { next_match_id: 1 }), match(3, 1, 0, 1, 2, { next_match_id: 1 })],
  })), { matches: [{ id: 3 }, { id: 2 }, { id: 1 }] }),
  printed("scoresheet-03", alone(), { ...EMPTY_SHEET, matches: [], places: [place(1, 1)] }),
  printed("scoresheet-04", festival(), { category_name: "Cadete · Masculino · Hasta 40 kg", matches: [], places: [place(1, null), place(2, null)] }),
  printed("scoresheet-05", staffed(scene()), { matches: [], places: [] }),
  printed("scoresheet-06", withTournament({ matches_start_at: "2026-11-15 13:00:00.000000" }, four(withdrawal(1, 2), {}, {}, { round_scores: [round(1, 2, 1, 5, 3, 3)] })), {
    matches: [
      { id: 1, status: "walkover", win_method: "withdrawal", forfeited_athlete_id: 2, estimated_start_at: null },
      { id: 2, in_combat: true, estimated_start_at: "2026-11-15T13:30:00Z" }, { id: 3, athlete_blue_name: null, athlete_blue_club_name: null, estimated_start_at: "2026-11-15T13:40:00Z" },
    ],
    places: [place(2, 3, 4), place(1, null), place(3, null), place(4, null)],
  }),
  printed("scoresheet-07", at("FINISHED", allFought()), { matches: [{ id: 1 }, { id: 2 }, { id: 3 }] }),
  { id: "scoresheet-08", scene: scored(8), request: seeScoresheet(), status: 422, body: detail("El acta es de combates: la de poomsae todavía no está disponible") },
  { id: "scoresheet-09", scene: at("WEIGH_IN", scored(null)), request: seeScoresheet(), status: 409, body: NOT_STARTED },
  { id: "scoresheet-10", scene: at("DRAFT", alone()), request: seeScoresheet(), status: 409, body: NOT_STARTED },
  { id: "scoresheet-11", scene: alone(), request: seeScoresheet(99), status: 404, body: NO_CATEGORY },
  { id: "scoresheet-12", scene: alone(), request: seeScoresheet("abc"), status: 422, body: problems(badPathId("category_id", "abc")) },
  printed("scoresheet-13", alone(), { category_id: 1 }, { request: seeScoresheet(1, AWARDS) }),
  printed("scoresheet-14", alone(), { category_id: 1 }, { request: seeScoresheet(1, "chief") }),
  refusedTo("scoresheet-15", alone(), seeScoresheet(1, "weigher"), {}),
  refusedTo("scoresheet-16", alone(), seeScoresheet(1, null), {}),
  printed("scoresheet-17", allFought({ athletes: [1, 2, 3, 4].map((id) => ({ ...SECRET_ATHLETE, id, ci: `7654321-${id}A` })) }), { matches: [{ id: 1 }, { id: 2 }, { id: 3 }] }, { absent: PRIVATE }),
  printed("scoresheet-18", four({ status: "BYE", winner_id: 1, athlete_blue_id: null, area_id: null, queue_position: null }, points(3), {}, { registrations: [1, 3, 4].map((id) => registration(id)) }), {
    matches: [{ id: 1, status: "bye", winner_id: 1, area_id: null, area_name: null, area_color: null, estimated_start_at: null }, { id: 2 }, { id: 3 }], places: [place(4, 3, 4), place(1, null), place(3, null)],
  }),
];

export const awards = [...listing, ...delivering, ...undelivering, ...printing];
