import { area, EMPTY_AREA, EXHIBITION, FOREIGN_AREA, FOREIGN_CATEGORY, hall, inCombat, OTHER_TOURNAMENT, OUT_OF_THE_QUEUES, pending, queued, queuesAre } from "./areas.ts";
import { HALF_EMOJI, PRIVATE } from "./athletes.ts";
import { SECRET_ATHLETE } from "./calls.ts";
import { badPathId, below, BROKEN_JSON, empty, EXPIRED, FORBIDDEN, inBody, missing, MISSING_TOKEN, NO_TOURNAMENT, notText, problems, tooLong } from "./errors.ts";
import { correctMatch, createExhibition, deleteExhibition, listExhibitions, seeCandidates, seeCorrections, seeExhibition, seeLive, seeQueue } from "./requests.ts";
import { athlete, automatic, bracket, type Case, category, detail, loadRound, match, NOW_STORED, points, registration, type Request, round, type Row, type Scene, scene, tournament, withdrawal, withTournament } from "./scene.ts";

const BYE = (winner: number): Row => ({ status: "BYE", winner_id: winner, area_id: null, queue_position: null });
const upTo = (count: number) => Array.from({ length: count }, (_, index) => index + 1);
const champions = (clubs: number[], more: Scene = {}): Scene =>
  scene({
    athletes: clubs.map((club, index) => athlete(index + 1, club)),
    categories: clubs.map((_, index) => category(index + 1)),
    registrations: clubs.map((_, index) => registration(index + 1, { category_id: index + 1 })),
    ...more,
  });
const candidate = (id: number, category_id: number, exhibition_brackets = 0) => ({ id, category_id, exhibition_brackets });
const FULL_NAME = "Única · Cadete · Masculino · Hasta 40 kg";
const NOT_STARTED = detail("Los resultados se conocen desde que empieza el torneo");
const candidatesOf = (id: string, from: Scene, body: object[], request = seeCandidates()): Case => ({ id, scene: from, request, status: 200, body });
const wonWithoutFight = (final: Row, more: Scene = {}) => scene({ athletes: upTo(2).map((id) => athlete(id, id)), registrations: upTo(2).map((id) => registration(id)), brackets: [bracket(2)], matches: [match(1, 1, 0, 1, 2, final)], ...more });
const exhibitionOf = (id: number, values: Row = {}) => bracket(2, { id, category_id: null, name: `Exhibición ${id}`, ...values });

const candidates: Case[] = [
  candidatesOf(
    "candidate-01",
    scene({
      athletes: upTo(4).map((id) => athlete(id, id === 4 ? 1 : id)), categories: [category(1), category(2, { gender: "FEMALE" }), category(3)],
      registrations: [registration(1, { category_id: 3 }), registration(2, { category_id: 2 }), registration(3, { category_id: 2, weigh_in_status: "NO_SHOW" })],
      brackets: [bracket(2, { category_id: 2 })], matches: [match(1, 1, 0, 3, 2, automatic(2))],
    }),
    [{ id: 2, name: "Atleta 2", club_id: 2, club_name: "Águila", category_id: 2, category_name: "Única · Cadete · Femenino · Hasta 40 kg", exhibition_brackets: 0 }, { id: 1, name: "Atleta 1", club_id: 1, club_name: "Zorros", category_id: 3, category_name: FULL_NAME, exhibition_brackets: 0 }],
  ),
  candidatesOf("candidate-02", wonWithoutFight(withdrawal(1, 2)), []),
  candidatesOf("candidate-03", wonWithoutFight(points(1)), []),
  candidatesOf("candidate-04", scene({ athletes: upTo(3).map((id) => athlete(id, 1)), categories: [category(1, { discipline: "POOMSAE" }), category(2, { age_division_id: 1, grade_group_id: null }), category(3)], registrations: upTo(3).map((id) => registration(id, { category_id: id, weigh_in_status: id === 3 ? "DISQUALIFIED" : "NOT_REQUIRED" })), poomsae_scores: [{ registration_id: 1, score: 9, recorded_by: "table", recorded_at: NOW_STORED }] }), []),
  candidatesOf(
    "candidate-05",
    scene({
      athletes: upTo(4).map((id) => athlete(id, 1)), registrations: upTo(4).map((id) => registration(id, { weigh_in_status: id === 1 ? "CLEARED" : "DISQUALIFIED" })), brackets: [bracket(4)],
      matches: [match(1, 1, 0, 1, 2, { ...automatic(1), next_match_id: 3 }), match(2, 1, 1, 3, 4, { status: "NO_CONTEST", next_match_id: 3 }), match(3, 2, 0, 1, null, automatic(1))],
    }),
    [candidate(1, 1)],
  ),
  candidatesOf("candidate-06", wonWithoutFight({}), []),
  candidatesOf(
    "candidate-07",
    champions([1, 2, 1], {
      categories: [...upTo(4).map((id) => category(id)), category(FOREIGN_CATEGORY, { tournament_id: OTHER_TOURNAMENT })], tournaments: [tournament(1, "IN_PROGRESS"), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")],
      registrations: [...upTo(3).map((id) => registration(id, { category_id: id })), registration(4, { athlete_id: 1, category_id: 4 }), registration(5, { athlete_id: 3, category_id: FOREIGN_CATEGORY })],
      brackets: [exhibitionOf(1, { size: 4 }), exhibitionOf(2), exhibitionOf(3, { tournament_id: OTHER_TOURNAMENT })],
      matches: [match(1, 1, 0, 1, null, { ...BYE(1), next_match_id: 3 }), match(2, 1, 1, 2, 3, { ...points(3), next_match_id: 3 }), match(3, 2, 0, 1, 3), match(4, 1, 0, 2, 1, { bracket_id: 2 }), match(5, 1, 0, 1, 2, { bracket_id: 3 })],
    }),
    [candidate(1, 1, 2), candidate(2, 2, 2), candidate(3, 3, 1), candidate(1, 4, 2)],
  ),
  candidatesOf("candidate-08", withTournament({ status: "FINISHED" }, champions([1])), [candidate(1, 1)], seeCandidates(1, "chief")),
  { id: "candidate-09", scene: withTournament({ status: "REGISTRATION_OPEN" }, champions([1])), request: seeCandidates(), status: 409, body: NOT_STARTED },
  { id: "candidate-10", scene: withTournament({ status: "DRAFT" }, champions([1])), request: seeCandidates(), status: 409, body: NOT_STARTED },
  { id: "candidate-11", scene: champions([1]), request: seeCandidates(99), status: 404, body: NO_TOURNAMENT },
  { id: "candidate-12", scene: champions([1]), request: seeCandidates(1, "table"), status: 403, body: FORBIDDEN },
  { id: "candidate-13", scene: champions([1]), request: seeCandidates(1, null), status: 401, body: MISSING_TOKEN },
  { id: "candidate-14", scene: champions([1]), request: seeCandidates("abc"), status: 422, body: problems(badPathId("tournament_id", "abc")) },
  { ...candidatesOf("candidate-15", champions([1], { athletes: [SECRET_ATHLETE] }), [candidate(1, 1)]), absent: PRIVATE },
  candidatesOf("candidate-16", champions([]), []),
];

const both = (...ids: number[]) => ({ athlete_ids: ids });
const created = (id: string, from: Scene, body: unknown, answer: object, after: Case["after"] = {}, more: Partial<Case> = {}): Case => ({ id, scene: from, request: createExhibition(body), status: 201, body: answer, after, ...more });
const notCreated = (id: string, from: Scene, body: unknown, status: number, answer: object, request = createExhibition(body)): Case => ({ id, scene: from, request, status, body: answer });
const badBody = (id: string, body: unknown, ...found: object[]) => notCreated(id, champions([1, 2]), body, 422, problems(...found));
const NOT_IN_PROGRESS = detail("Las llaves de exhibición solo se arman y se borran con el torneo en curso");
const NO_SUCH_AREA = detail("El área no existe en este torneo");
const notChampions = (names: string) => detail(`No son campeones sin pelea de este torneo: ${names}`);
const tooFew = (input: number[]) => inBody("too_short", "athlete_ids", "Tiene que tener al menos 2 elementos", input, { field_type: "List", min_length: 2, actual_length: input.length });
const inArea = (area_id: number, queue_position: number) => ({ matches: [{ area_id, queue_position }] });
const FINAL_OF_THE_FIRST = 11;
const withQueues = (matches: Row[], more: Scene = {}) => champions([1, 2, 1, 2], { categories: upTo(9).map((id) => category(id)), registrations: upTo(4).map((id) => registration(id, { category_id: id + 5 })), brackets: [bracket(8), bracket(8, { id: 2, category_id: 2 })], matches: [...matches.map((row) => ({ ...row, next_match_id: FINAL_OF_THE_FIRST + (row.bracket_id === 2 ? 1 : 0) })), match(FINAL_OF_THE_FIRST, 3, 0, null, null, OUT_OF_THE_QUEUES), match(FINAL_OF_THE_FIRST + 1, 3, 0, null, null, { bracket_id: 2, ...OUT_OF_THE_QUEUES })], ...more });
const NAMED = (...names: string[]) => champions([1, 2], { brackets: names.map((name, index) => exhibitionOf(index + 1, { name })) });

const creating: Case[] = [
  created(
    "newexhibition-01", champions([1, 2]), both(1, 2),
    {
      id: 1, category_id: null, tournament_id: 1, name: "Exhibición 1", size: 2, generated_at: "2026-11-15T14:00:00",
      matches: [{ id: 1, round_number: 1, slot: 0, status: "pending", winner_id: null, winner_name: null, next_match_id: null, forfeited_athlete_id: null, athlete_red_disqualified: false, athlete_blue_disqualified: false, round_scores: [], in_combat: false, area_id: 1, queue_position: 1, phase: "pending", red_inspected: false, blue_inspected: false, finished_at: null, win_method: null }],
    },
    { brackets: { 1: { category_id: null, tournament_id: 1, name: "Exhibición 1", size: 2, generated_at: NOW_STORED } }, matches: { 1: { bracket_id: 1, area_id: 1, queue_position: 1, phase: "PENDING" } }, categories: { 1: { area_id: null } } },
  ),
  { id: "newexhibition-02", scene: champions([1, 2, 1]), before: [createExhibition(both(3, 1))], request: seeCandidates(), status: 200, body: [candidate(1, 1, 1), candidate(2, 2, 0), candidate(3, 3, 1)] },
  created("newexhibition-03", champions([1, 2, 3]), both(1, 2, 3), { size: 4, matches: [{ status: "bye", area_id: null, queue_position: null, next_match_id: 3, athlete_blue_id: null, athlete_blue_name: null }, { status: "pending", area_id: 1, queue_position: 1, next_match_id: 3 }, { round_number: 2, slot: 0, status: "pending", athlete_blue_id: null, area_id: 1, queue_position: 2 }] }, {}, { firstRound: ["BYE", "PENDING"], laterRounds: ["PENDING"] }),
  created(
    "newexhibition-04", champions([1, 2, 1, 2, 1]), both(5, 4, 3, 2, 1),
    { size: 8, matches: [{ status: "bye" }, { status: "pending", queue_position: 1 }, { status: "bye" }, { status: "bye" }, { round_number: 2, slot: 0, queue_position: 2 }, { round_number: 2, slot: 1, queue_position: 3 }, { round_number: 3, queue_position: 4, next_match_id: null }] }, {},
    { firstRound: ["BYE", "PENDING", "BYE", "BYE"], laterRounds: ["PENDING", "PENDING", "PENDING"] },
  ),
  created("newexhibition-05", champions([1, 2]), { ...both(1, 2), name: "  Final de campeones " }, { name: "Final de campeones" }, { brackets: { 1: { name: "Final de campeones" } } }),
  created("newexhibition-06", champions([1, 2]), { ...both(1, 2), name: null, area_id: null }, { name: "Exhibición 1", ...inArea(1, 1) }),
  created("newexhibition-07", NAMED("Exhibición 2"), both(1, 2), { id: 2, name: "Exhibición 3" }),
  created("newexhibition-08", NAMED("Gala", "Gala"), both(1, 2), { id: 3, name: "Exhibición 2" }),
  created("newexhibition-09", NAMED("Gala"), { ...both(1, 2), name: "Gala" }, { id: 2, name: "Gala" }),
  created("newexhibition-10", withQueues([queued(1, 1, 2, 2), queued(2, 1, 2, 7, points(1))]), { ...both(1, 2), area_id: 2 }, inArea(2, 8), { matches: { 1: { area_id: 2, queue_position: 2 }, 2: { queue_position: 7 } } }),
  created("newexhibition-11", withQueues([queued(1, 1, 1, 1), queued(2, 1, 2, 1), queued(3, 2, 2, 2), queued(4, 2, 2, 3, points(1))], { round_scores: inCombat(2, 3) }), both(1, 2), inArea(2, 4)),
  created("newexhibition-12", withQueues([queued(1, 1, 1, 1), queued(2, 1, 1, 2), queued(3, 2, 2, 1), queued(4, 2, 2, 2)]), both(1, 2), inArea(1, 3)),
  notCreated("newexhibition-13", champions([1, 2]), { ...both(1, 2), area_id: 99 }, 422, NO_SUCH_AREA),
  notCreated("newexhibition-14", champions([1, 2], { tournaments: [tournament(1, "IN_PROGRESS"), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")], areas: [area(1), area(FOREIGN_AREA, { tournament_id: OTHER_TOURNAMENT })] }), { ...both(1, 2), area_id: FOREIGN_AREA }, 422, NO_SUCH_AREA),
  notCreated("newexhibition-15", wonWithoutFight(points(1), { athletes: [athlete(1, 1), athlete(2, 2), athlete(3, 1, "Zoe")], categories: [category(1), category(2)], registrations: [registration(1), registration(2), registration(3, { category_id: 2 })] }), both(99, 3, 2, 1), 422, notChampions("99, Atleta 2, Atleta 1")),
  notCreated("newexhibition-16", champions([1, 2], { tournaments: [tournament(1, "IN_PROGRESS"), tournament(OTHER_TOURNAMENT, "IN_PROGRESS")], categories: [category(1), category(2, { tournament_id: OTHER_TOURNAMENT })] }), both(1, 2), 422, notChampions("Atleta 2")),
  notCreated("newexhibition-17", champions([1, 2]), { ...both(1, 7), area_id: 99 }, 422, notChampions("7")),
  notCreated("newexhibition-18", withTournament({ status: "REGISTRATION_OPEN" }, champions([1, 2])), both(1, 2), 409, NOT_IN_PROGRESS),
  notCreated("newexhibition-19", withTournament({ status: "FINISHED" }, champions([1, 2])), both(1, 7), 409, NOT_IN_PROGRESS),
  notCreated("newexhibition-20", champions([1, 2]), both(1, 2), 404, NO_TOURNAMENT, createExhibition(both(1, 2), 99)),
  badBody("newexhibition-21", both(1), tooFew([1])),
  badBody("newexhibition-22", both(), tooFew([])),
  badBody("newexhibition-23", both(1, 2, 1), inBody("value_error", "athlete_ids", "Un atleta no puede repetirse en la llave", [1, 2, 1], { error: {} })),
  badBody("newexhibition-24", { athlete_ids: [0, "x", 0], name: 5, area_id: 0 }, below(["athlete_ids", 0], 1, 0), inBody("int_parsing", ["athlete_ids", 1], "Tiene que ser un número entero", "x"), below(["athlete_ids", 2], 1, 0), notText("name", 5), below("area_id", 1, 0)),
  badBody("newexhibition-25", { ...both(1, 2), name: "" }, empty("name", "")),
  badBody("newexhibition-26", { ...both(1, 2), name: "x".repeat(61) }, tooLong("name", 60, "x".repeat(61))),
  badBody("newexhibition-27", { ...both(1, 2), name: HALF_EMOJI }, notText("name", HALF_EMOJI)),
  badBody("newexhibition-28", {}, missing("athlete_ids", {})),
  notCreated("newexhibition-29", champions([1, 2]), null, 403, FORBIDDEN, createExhibition(both(1, 2), 1, "table")),
  notCreated("newexhibition-30", champions([1, 2]), null, 401, MISSING_TOKEN, createExhibition(both(1, 2), 1, null)),
  created("newexhibition-31", champions([1, 1]), { ...both(2, 1), size: 8, category_id: 1 }, { size: 2, category_id: null }, {}, { request: createExhibition({ ...both(2, 1), size: 8, category_id: 1 }, 1, "chief") }),
  notCreated("newexhibition-32", champions([1, 2]), null, 422, BROKEN_JSON, createExhibition("{", 1, null)),
  notCreated("newexhibition-33", champions([1, 2]), null, 422, problems(badPathId("tournament_id", "abc"), tooFew([1])), createExhibition(both(1), "abc")),
  created("newexhibition-34", champions([1, 2], { brackets: [exhibitionOf(1)], matches: [match(1, 1, 0, 1, 2)] }), both(1, 2), { id: 2, name: "Exhibición 2", ...inArea(2, 1) }),
  { id: "newexhibition-35", scene: champions([1, 2]), before: [seeLive(), createExhibition(both(1, 2))], request: seeLive(), status: 200, body: { areas: [{ id: 1, current_match: null, next_matches: [{ id: 1, category_id: null, bracket_name: "Exhibición 1", bracket_rounds: 1, rounds_to_win: 2 }] }, { id: 2, next_matches: [] }] } },
  { id: "newexhibition-36", scene: champions([1, 2]), before: [createExhibition(both(1, 2)), loadRound(1, 1, 5, 3), loadRound(1, 2, 5, 3)], request: seeCandidates(), status: 200, body: [candidate(1, 1, 1), candidate(2, 2, 1)] },
  created("newexhibition-37", champions([1, 2]), { ...both(1, 2), name: ` ${"🥋".repeat(60)} ` }, { name: "🥋".repeat(60) }),
  badBody("newexhibition-38", { ...both(1, 2), name: "   " }, empty("name", "   ")),
  badBody("newexhibition-39", { athlete_ids: ["x"] }, inBody("int_parsing", ["athlete_ids", 0], "Tiene que ser un número entero", "x")),
];

const NO_EXHIBITION = detail("Llave de exhibición no encontrada");
const THREE_FIGHTERS: Scene = { athletes: upTo(3).map((id) => athlete(id, id)) };
const shows = [
  match(5, 1, 0, 1, 2, { bracket_id: EXHIBITION, ...points(1) }), match(1, 1, 0, 1, null, { ...BYE(1), bracket_id: 7, next_match_id: 3 }), match(2, 1, 1, 2, 3, { bracket_id: 7, next_match_id: 3, area_id: 2, queue_position: 1 }), match(3, 2, 0, 1, null, { bracket_id: 7, area_id: 2, queue_position: 2 }), match(8, 1, 0, 1, 3, { bracket_id: 8 }), match(9, 1, 0, 1, 3),
];
const gala = (status = "IN_PROGRESS", more: Scene = {}) => hall(shows, { ...THREE_FIGHTERS, brackets: [bracket(8), exhibitionOf(7, { name: "Gala", size: 4 }), exhibitionOf(EXHIBITION), exhibitionOf(8, { tournament_id: OTHER_TOURNAMENT })], round_scores: [round(2, 5, 1, 5, 3, 1), round(1, 5, 2, 9, 1, 1)], ...more }, status);
const SMALL = { id: EXHIBITION, category_id: null, tournament_id: 1, name: "Exhibición 4", size: 2, generated_at: "2026-11-15T13:00:00", matches: [{ id: 5, status: "finished", winner_id: 1, winner_name: "Atleta 1", round_scores: [{ id: 2, round_number: 1 }, { id: 1, round_number: 2 }], phase: null }] };
const GALA = { id: 7, name: "Gala", size: 4, matches: [{ id: 1, status: "bye", athlete_red_name: "Atleta 1", athlete_blue_id: null, next_match_id: 3 }, { id: 2, athlete_blue_name: "Atleta 3", area_id: 2 }, { id: 3, round_number: 2, athlete_red_id: 1, athlete_blue_name: null }] };
const seen = (id: string, from: Scene, request: Request, body: unknown, more: Partial<Case> = {}): Case => ({ id, scene: from, request, status: 200, body, ...more });
const hidden = (id: string, from: Scene, request: Request, body: object, status = 404): Case => ({ id, scene: from, request, status, body });
const withSecret = gala("IN_PROGRESS", { athletes: [SECRET_ATHLETE, athlete(2, 2), athlete(3, 3)], registrations: [registration(1, { weigh_in_status: "DISQUALIFIED" })] });
const nobodyDisqualified = { matches: [{ id: 5, athlete_red_disqualified: false, athlete_blue_disqualified: false }] };

const seeing: Case[] = [
  seen("exhibitions-01", gala(), listExhibitions(), [SMALL, GALA]),
  seen("exhibitions-02", hall([], { brackets: [bracket(8)] }), listExhibitions(), []),
  seen("exhibitions-03", gala(), listExhibitions(OTHER_TOURNAMENT), [{ id: 8, tournament_id: OTHER_TOURNAMENT, matches: [{ id: 8 }] }]),
  hidden("exhibitions-04", gala("DRAFT"), listExhibitions(), NO_TOURNAMENT),
  hidden("exhibitions-05", gala("DRAFT"), listExhibitions(1, "table"), NO_TOURNAMENT),
  seen("exhibitions-06", gala("DRAFT"), listExhibitions(1, "chief"), [{ id: EXHIBITION }, { id: 7 }]),
  hidden("exhibitions-07", gala(), listExhibitions(99), NO_TOURNAMENT),
  hidden("exhibitions-08", gala(), listExhibitions(1, "expired"), EXPIRED, 401),
  hidden("exhibitions-09", gala(), listExhibitions("abc"), problems(badPathId("tournament_id", "abc")), 422),
  seen("exhibitions-10", withSecret, listExhibitions(), [nobodyDisqualified, { id: 7 }], { absent: PRIVATE }),
  seen("exhibitions-11", gala("FINISHED"), listExhibitions(), [{ id: EXHIBITION }, { id: 7 }]),
  seen("exhibition-01", gala(), seeExhibition(EXHIBITION), SMALL, { absent: ["recorded_by"] }),
  seen("exhibition-02", gala(), seeExhibition(7), GALA),
  hidden("exhibition-03", gala(), seeExhibition(1), NO_EXHIBITION),
  hidden("exhibition-04", gala(), seeExhibition(99), NO_EXHIBITION),
  hidden("exhibition-05", gala("DRAFT"), seeExhibition(7), NO_EXHIBITION),
  hidden("exhibition-06", gala("DRAFT"), seeExhibition(7, "table"), NO_EXHIBITION),
  seen("exhibition-07", gala("DRAFT"), seeExhibition(7, "admin"), GALA),
  hidden("exhibition-08", gala(), seeExhibition(7, "garbage"), detail("Token inválido"), 401),
  hidden("exhibition-09", gala(), seeExhibition("abc"), problems(badPathId("bracket_id", "abc")), 422),
  seen("exhibition-10", withSecret, seeExhibition(EXHIBITION), nobodyDisqualified, { absent: PRIVATE }),
  seen("exhibition-11", gala("FINISHED"), seeExhibition(EXHIBITION), SMALL),
];

const HAS_ROUNDS = detail("La llave ya tiene rounds cargados: no se puede borrar");
const [FIRST, SECOND, THIRD] = [match(1, 1, 0, 1, 2, { bracket_id: EXHIBITION, next_match_id: 3 }), match(2, 1, 1, 3, 1, { bracket_id: EXHIBITION, next_match_id: 3, area_id: 2, queue_position: 1 }), match(3, 2, 0, null, null, { bracket_id: EXHIBITION })];
const twoAreas = (first: Row = {}, more: Scene = {}, status?: string) =>
  hall([{ ...FIRST, ...first }, SECOND, THIRD, queued(4, 1, 1, 2, points(1)), queued(5, 1, 1, 4), queued(6, 2, 2, 3), queued(7, 3, EMPTY_AREA, 5)], { ...THREE_FIGHTERS, ...more }, status);
const removed = (id: string, from: Scene, after: Case["after"] = {}, request = deleteExhibition(EXHIBITION)): Case => ({ id, scene: from, request, status: 204, after });
const kept = (id: string, from: Scene, request: Request, status: number, body: object): Case => ({ id, scene: from, request, status, body, after: { brackets: { [EXHIBITION]: { category_id: null } } } });

const deleting: Case[] = [
  removed("delexhibition-01", twoAreas(), { matches: { ...queuesAre({ 1: [4, 5], 2: [6] }), 7: { area_id: EMPTY_AREA, queue_position: 5 } }, brackets: { 1: { category_id: 1 } } }),
  { id: "delexhibition-02", scene: twoAreas(), before: [deleteExhibition(EXHIBITION)], request: seeExhibition(EXHIBITION), status: 404, body: NO_EXHIBITION },
  { id: "delexhibition-03", scene: twoAreas(), before: [deleteExhibition(EXHIBITION)], request: seeQueue(1), status: 200, body: [{ id: 4 }, { id: 5 }] },
  kept("delexhibition-04", twoAreas({}, { round_scores: [round(1, 2, 1, 5, 3, 3)] }), deleteExhibition(EXHIBITION), 409, HAS_ROUNDS),
  kept("delexhibition-05", twoAreas(points(1), { round_scores: [round(1, 1, 1, 5, 3, 1), round(2, 1, 2, 5, 3, 1)] }), deleteExhibition(EXHIBITION), 409, HAS_ROUNDS),
  removed("delexhibition-06", twoAreas(withdrawal(1, 2)), { matches: queuesAre({ 1: [4, 5], 2: [6] }) }),
  removed("delexhibition-07", twoAreas(withdrawal(1, 2), { match_corrections: [{ id: 1, match_id: 1, corrected_by: "admin", corrected_at: NOW_STORED, previous: "{}" }] })),
  { ...kept("delexhibition-08", twoAreas(), deleteExhibition(1), 404, NO_EXHIBITION), after: { brackets: { 1: { category_id: 1 } }, matches: { 4: { bracket_id: 1, queue_position: 2 }, 5: { bracket_id: 1, queue_position: 4 } } } },
  kept("delexhibition-09", twoAreas(), deleteExhibition(99), 404, NO_EXHIBITION),
  kept("delexhibition-10", twoAreas({}, {}, "FINISHED"), deleteExhibition(EXHIBITION), 409, NOT_IN_PROGRESS),
  kept("delexhibition-11", twoAreas({}, { round_scores: [round(1, 1, 1, 5, 3, 1)] }, "FINISHED"), deleteExhibition(EXHIBITION), 409, NOT_IN_PROGRESS),
  kept("delexhibition-12", twoAreas(), deleteExhibition(EXHIBITION, "table"), 403, FORBIDDEN),
  kept("delexhibition-13", twoAreas(), deleteExhibition(EXHIBITION, null), 401, MISSING_TOKEN),
  removed("delexhibition-14", twoAreas(), {}, deleteExhibition(EXHIBITION, "chief")),
  kept("delexhibition-15", twoAreas(), deleteExhibition("abc"), 422, problems(badPathId("bracket_id", "abc"))),
  { id: "delexhibition-16", scene: twoAreas({}, {}, "FINISHED"), request: deleteExhibition(1), status: 404, body: NO_EXHIBITION },
  { id: "delexhibition-17", scene: twoAreas(), before: [seeLive(), deleteExhibition(EXHIBITION)], request: seeLive(), status: 200, body: { areas: [{ id: 1, next_matches: [{ id: 5, queue_position: 2 }] }, { id: 2, next_matches: [{ id: 6, queue_position: 1 }] }, { id: EMPTY_AREA }] } },
  { id: "delexhibition-18", scene: twoAreas(OUT_OF_THE_QUEUES, { matches: [{ ...FIRST, ...OUT_OF_THE_QUEUES }, { ...SECOND, ...OUT_OF_THE_QUEUES }, { ...THIRD, ...OUT_OF_THE_QUEUES }, ...pending(1, [4, 1])] }), request: deleteExhibition(EXHIBITION), status: 204, after: { matches: queuesAre({ 1: [4] }) } },
  { id: "delexhibition-19", scene: champions([1, 2], { brackets: [exhibitionOf(1)], matches: [match(1, 1, 0, 1, 2)] }), before: [deleteExhibition()], request: seeCandidates(), status: 200, body: [candidate(1, 1, 0), candidate(2, 2, 0)] },
  { id: "delexhibition-20", scene: twoAreas(withdrawal(1, 2)), before: [deleteExhibition(EXHIBITION)], request: seeCorrections(1), status: 404, body: detail("Combate no encontrado") },
  { ...removed("delexhibition-21", twoAreas(points(1), { round_scores: [round(1, 1, 1, 5, 3, 1), round(2, 1, 2, 5, 3, 1)] })), before: [correctMatch({ round_scores: [], win_method: "withdrawal", winner_id: 1 })] },
];

export const exhibition = [...candidates, ...creating, ...seeing, ...deleting];
