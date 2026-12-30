import { area, EMPTY_AREA, FOREIGN_AREA, FOREIGN_CATEGORY, FOREIGN_DIVISION, hall, inCombat, OTHER_TOURNAMENT, OUT_OF_THE_QUEUES, pending, queued, queuesAre, READY, refusedTo } from "./areas.ts";
import { FESTIVAL, POOMSAE } from "./categories.ts";
import { BROKEN_JSON, inBody, missing, NO_TOURNAMENT, problems, tooMany } from "./errors.ts";
import { assignArea } from "./requests.ts";
import { type Case, category, detail, points, type Row, type Scene } from "./scene.ts";

const NO_SUCH_AREA = detail("El área no existe en este torneo");
const IDS_AND_FILTERS = detail("Las categorías se eligen por lista de ids o por filtros (división de edad, género o modalidad), no por las dos a la vez");
const NOTHING_CHOSEN = detail("Falta indicar qué categorías: una lista de ids o un filtro (división de edad, género o modalidad)");
const NO_SUCH_CATEGORY = detail("Alguna categoría no existe en este torneo");
const NO_SUCH_DIVISION = detail("La división de edad no existe en este torneo");

const offered = hall([], {
  categories: [
    category(1, { area_id: 1 }),
    category(2, { area_id: 2, gender: "FEMALE" }),
    category(3, POOMSAE),
    category(4, { ...POOMSAE, gender: "FEMALE" }),
    category(5, { ...FESTIVAL, gender: "FEMALE" }),
    category(6, { ...FESTIVAL, ...POOMSAE, gender: "FEMALE", age_division_id: 1 }),
    category(FOREIGN_CATEGORY, { tournament_id: OTHER_TOURNAMENT, age_division_id: FOREIGN_DIVISION, grade_group_id: null, gender: "FEMALE" }),
  ],
}, "DRAFT");
const BEFORE: Record<number, number | null> = { 1: 1, 2: 2, 3: null, 4: null, 5: null, 6: null, [FOREIGN_CATEGORY]: null };
const areasAre = (changes: Record<number, number | null> = {}): Record<number, Row> => Object.fromEntries(Object.entries({ ...BEFORE, ...changes }).map(([id, area_id]) => [id, { area_id }]));
const gives = (id: string, area_id: number | null, chosen: object, changed: number[], { base = offered, who = "admin" }: { base?: Scene; who?: string } = {}): Case => ({
  id, scene: base, request: assignArea({ area_id, ...chosen }, who), status: 200, body: changed.map((category_id) => ({ id: category_id, area_id })),
  after: { categories: areasAre(Object.fromEntries(changed.map((category_id) => [category_id, area_id]))) },
});
const rejects = (id: string, body: unknown, answer: object, status = 422, tournamentId = 1): Case => ({ id, scene: offered, request: assignArea(body, "admin", tournamentId), status, body: answer, after: { categories: areasAre() } });
const moves = (id: string, scene: Scene, body: object, changed: number[], matches: Record<number, Row>): Case => ({ id, scene, request: assignArea(body), status: 200, body: changed.map((category_id) => ({ id: category_id })), after: { matches } });
const FIRST_WHOLE = {
  id: 1, tournament_id: 1, discipline: "sparring", gender: "male", age_label: "Cadete", min_age: 10, max_age: null, weight_label: "Hasta 40 kg", min_weight: null, max_weight: 40, rounds_to_win: 2, area_id: 2,
  grade_group_id: 1, grade_group_name: "Única", name: "Única · Cadete · Masculino · Hasta 40 kg", has_bracket: true, is_festival: false,
};
const FESTIVAL_WHOLE = {
  id: 5, tournament_id: 1, discipline: "sparring", gender: "female", age_label: "Festival", min_age: 0, max_age: 9, weight_label: "Todos los pesos", min_weight: null, max_weight: null, rounds_to_win: 2, area_id: 2,
  grade_group_id: null, grade_group_name: null, name: "Festival · Femenino · Todos los pesos", has_bracket: false, is_festival: true,
};
const NOT_WHOLE = "Tiene que ser un número entero";

export const categoryAreas: Case[] = [
  { ...gives("assign-01", 2, { category_ids: [5, 1] }, [1, 5]), body: [FIRST_WHOLE, FESTIVAL_WHOLE] },
  gives("assign-02", 2, { category_ids: [2, 3] }, [3]),
  moves("assign-03", hall([...pending(1, [1, 1]), ...pending(2, [2, 1])]), { area_id: 1, category_ids: [1] }, [], queuesAre({ 1: [1], 2: [2] })),
  { ...moves("assign-04", hall(pending(1, [1, 1], [2, 1])), { area_id: null, category_ids: [1] }, [1], queuesAre({ 1: [1, 2] })), body: [{ id: 1, area_id: null }] },
  gives("assign-05", EMPTY_AREA, { age_division_id: 1 }, [5, 6]),
  gives("assign-06", EMPTY_AREA, { gender: "female" }, [2, 4, 5, 6]),
  gives("assign-07", EMPTY_AREA, { discipline: "poomsae" }, [3, 4, 6]),
  gives("assign-08", EMPTY_AREA, { age_division_id: 2, gender: "female", discipline: "poomsae" }, [4]),
  gives("assign-09", EMPTY_AREA, { age_division_id: 1, gender: "male" }, []),
  rejects("assign-10", { area_id: 2, category_ids: [1], gender: "male" }, IDS_AND_FILTERS),
  rejects("assign-11", { area_id: 2 }, NOTHING_CHOSEN),
  rejects("assign-12", { area_id: 2, category_ids: [] }, NOTHING_CHOSEN),
  gives("assign-13", EMPTY_AREA, { category_ids: [], gender: "male" }, [1, 3]),
  gives("assign-14", EMPTY_AREA, { category_ids: [1], age_division_id: null, gender: null, discipline: null }, [1]),
  gives("assign-15", EMPTY_AREA, { category_ids: [1, 1] }, [1]),
  rejects("assign-16", { area_id: 2, category_ids: [1, 99] }, NO_SUCH_CATEGORY),
  rejects("assign-17", { area_id: 2, category_ids: [1, FOREIGN_CATEGORY] }, NO_SUCH_CATEGORY),
  rejects("assign-18", { area_id: 99, category_ids: [1] }, NO_SUCH_AREA),
  rejects("assign-19", { area_id: FOREIGN_AREA, category_ids: [1] }, NO_SUCH_AREA),
  rejects("assign-20", { area_id: 2, age_division_id: 99 }, NO_SUCH_DIVISION),
  rejects("assign-21", { area_id: 2, age_division_id: FOREIGN_DIVISION }, NO_SUCH_DIVISION),
  rejects("assign-22", { area_id: 99 }, NO_SUCH_AREA),
  rejects("assign-23", { area_id: 99, category_ids: [1] }, NO_TOURNAMENT, 404, 99),
  rejects("assign-24", {}, problems(missing("area_id", {}))),
  moves(
    "assign-25",
    hall([queued(1, 1, 1, 1), queued(2, 3, 1, 2), queued(3, 2, 1, 3), queued(4, 1, 1, 4, { athlete_red_id: null, athlete_blue_id: null }), queued(5, 2, 1, 5), ...pending(EMPTY_AREA, [6, 2])], { categories: [category(1, { area_id: 1 }), category(2, { area_id: 1 }), category(3, { area_id: 1 })], areas: [area(1), area(2), area(EMPTY_AREA)] }),
    { area_id: EMPTY_AREA, category_ids: [3, 1] }, [1, 3], queuesAre({ 1: [3, 5], [EMPTY_AREA]: [6, 1, 2, 4] }),
  ),
  moves("assign-26", hall([queued(1, 1, 1, 1, points(1)), queued(2, 1, 1, 2), queued(3, 1, 1, 3)], { round_scores: inCombat(1, 3) }), { area_id: 2, category_ids: [1] }, [1], queuesAre({ 1: [1, 3], 2: [2] })),
  moves("assign-27", hall([...pending(1, [4, 3], [3, 3]), ...pending(2, [1, 3], [2, 3])]), { area_id: EMPTY_AREA, category_ids: [3] }, [3], queuesAre({ [EMPTY_AREA]: [4, 3, 1, 2] })),
  moves("assign-28", hall([...pending(1, [1, 1], [2, 1]), ...pending(2, [3, 1], [4, 2])]), { area_id: 2, category_ids: [1] }, [1], queuesAre({ 2: [3, 4, 1, 2] })),
  moves("assign-29", hall([queued(1, 1, null, null, { status: "BYE", winner_id: 1, athlete_blue_id: null }), queued(2, 1, 1, 1)]), { area_id: 2, category_ids: [1] }, [1], { 1: OUT_OF_THE_QUEUES, ...queuesAre({ 2: [2] }) }),
  moves("assign-30", hall([queued(1, 1, 1, 1, READY)]), { area_id: 2, category_ids: [1] }, [1], { 1: { ...READY, area_id: 2, queue_position: 1 } }),
  gives("assign-31", 2, { category_ids: Array(1000).fill(1) }, [1]),
  rejects("assign-32", { area_id: 2, category_ids: Array(1001).fill(1) }, problems(tooMany("category_ids", 1000, Array(1001).fill(1)))),
  rejects("assign-33", { discipline: "SPARRING", gender: "otro", age_division_id: 1.5, category_ids: [1, "x"], area_id: 0 }, problems(
    inBody("greater_than_equal", "area_id", "Tiene que ser 1 o más", 0, { ge: 1 }),
    inBody("int_parsing", ["category_ids", 1], NOT_WHOLE, "x"),
    inBody("int_from_float", "age_division_id", NOT_WHOLE, 1.5),
    inBody("enum", "gender", "Tiene que ser uno de: 'male' o 'female'", "otro", { expected: "'male' or 'female'" }),
    inBody("enum", "discipline", "Tiene que ser uno de: 'sparring' o 'poomsae'", "SPARRING", { expected: "'sparring' or 'poomsae'" }),
  )),
  refusedTo("assign-34", offered, assignArea({ area_id: 2, category_ids: [1] }, "table"), { categories: areasAre() }),
  refusedTo("assign-35", offered, assignArea({ area_id: 2, category_ids: [1] }, null), { categories: areasAre() }),
  gives("assign-36", 2, { category_ids: [1] }, [1], { who: "chief" }),
  moves("assign-37", hall([queued(1, 1, 1, 1, points(1))], {}, "FINISHED"), { area_id: 2, category_ids: [1] }, [1], queuesAre({ 1: [1] })),
  { id: "assign-38", scene: offered, request: assignArea("{", null), status: 422, body: BROKEN_JSON },
  { id: "assign-39", scene: offered, request: assignArea({ area_id: FOREIGN_AREA, gender: "female" }, "admin", OTHER_TOURNAMENT), status: 200, body: [{ id: FOREIGN_CATEGORY }], after: { categories: areasAre({ [FOREIGN_CATEGORY]: FOREIGN_AREA }) } },
  gives("assign-40", 1, { category_ids: [2] }, [2]),
  rejects("assign-41", { area_id: 2, category_ids: [99], gender: "male" }, IDS_AND_FILTERS),
  moves("assign-42", hall([queued(1, 1, null, null), queued(2, 1, 1, 1)]), { area_id: 2, category_ids: [1] }, [1], { 1: OUT_OF_THE_QUEUES, ...queuesAre({ 2: [2] }) }),
];
