import { above, below, CHALLENGE, FORBIDDEN, inBody, missing, MISSING_TOKEN, NO_TOURNAMENT, problems } from "./errors.ts";
import { createTournament, listCategories, replaceStructure, seeStructure } from "./requests.ts";
import { type Case, category, detail, type Row, type Scene, scene, tournament } from "./scene.ts";

type Limits = { male: unknown; female: unknown };
type Group = { id?: unknown; name: unknown; from_grade: unknown; poomsae_min_gold?: unknown; poomsae_min_silver?: unknown; poomsae_min_bronze?: unknown };
type Division = { id?: unknown; name: unknown; from_age: unknown; weight_limits: unknown };

const NO_MINIMUMS = { poomsae_min_gold: null, poomsae_min_silver: null, poomsae_min_bronze: null };
const NO_LIMITS: Limits = { male: [], female: [] };
const INFANTIL = [26, 29, 32, 35, 38, 41, 44, 47, 50, 53, 56];
const shownDivision = (id: number, name: string, from_age: number, to_age: number | null, male: number[], female: number[]) => ({ id, name, from_age, to_age, has_weight_divisions: id > 1, weight_limits: { male, female } });

export const INITIAL_STRUCTURE = {
  grade_groups: [
    { id: 1, name: "Principiantes", from_grade: "kup_10", to_grade: "kup_6", ...NO_MINIMUMS },
    { id: 2, name: "Novatos", from_grade: "kup_5", to_grade: "kup_2", ...NO_MINIMUMS },
    { id: 3, name: "Avanzados", from_grade: "kup_1", to_grade: "dan", ...NO_MINIMUMS },
  ],
  age_divisions: [
    shownDivision(1, "Festival", 0, 9, [], []),
    shownDivision(2, "Infantil", 10, 11, INFANTIL, INFANTIL),
    shownDivision(3, "Cadete", 12, 14, [33, 37, 41, 45, 49, 53, 57, 61, 65], [29, 33, 37, 41, 44, 47, 51, 55, 59]),
    shownDivision(4, "Junior", 15, 17, [48, 55, 63, 73], [44, 49, 55, 63]),
    shownDivision(5, "Mayores", 18, 29, [58, 68, 80], [49, 57, 67]),
    shownDivision(6, "Senior", 30, null, [58, 68, 80], [49, 57, 67]),
  ],
};

const INITIAL_GROUPS = ["Principiantes", "Novatos", "Avanzados"];
const INFANTIL_WEIGHTS = "Hasta 26, 26.1–29, 29.1–32, 32.1–35, 35.1–38, 38.1–41, 41.1–44, 44.1–47, 47.1–50, 50.1–53, 53.1–56, Más de 56";
const INITIAL_WEIGHTS = [
  ["Infantil", INFANTIL_WEIGHTS, INFANTIL_WEIGHTS],
  ["Cadete", "Hasta 33, 33.1–37, 37.1–41, 41.1–45, 45.1–49, 49.1–53, 53.1–57, 57.1–61, 61.1–65, Más de 65", "Hasta 29, 29.1–33, 33.1–37, 37.1–41, 41.1–44, 44.1–47, 47.1–51, 51.1–55, 55.1–59, Más de 59"],
  ["Junior", "Hasta 48, 48.1–55, 55.1–63, 63.1–73, Más de 73", "Hasta 44, 44.1–49, 49.1–55, 55.1–63, Más de 63"],
  ["Mayores", "Hasta 58, 58.1–68, 68.1–80, Más de 80", "Hasta 49, 49.1–57, 57.1–67, Más de 67"],
  ["Senior", "Hasta 58, 58.1–68, 68.1–80, Más de 80", "Hasta 49, 49.1–57, 57.1–67, Más de 67"],
] as const;
export const INITIAL_CATEGORY_NAMES = [
  "Festival · Masculino · Todos los pesos",
  "Festival · Femenino · Todos los pesos",
  ...INITIAL_WEIGHTS.flatMap(([age, male, female]) =>
    INITIAL_GROUPS.flatMap((group) => [
      ...male.split(", ").map((weight) => `${group} · ${age} · Masculino · ${weight} kg`),
      ...female.split(", ").map((weight) => `${group} · ${age} · Femenino · ${weight} kg`),
    ]),
  ),
  ...INITIAL_WEIGHTS.flatMap(([age]) => INITIAL_GROUPS.flatMap((group) => [`Poomsae · ${group} · ${age} · Masculino`, `Poomsae · ${group} · ${age} · Femenino`])),
];

const limit = (id: number, age_division_id: number, gender: string, position: number, upper_limit: number): Row => ({ id, age_division_id, gender, position, upper_limit });
const group = (id: number, position: number, name: string, from_grade: string, values: Row = {}): Row => ({ id, tournament_id: 1, position, name, from_grade, ...NO_MINIMUMS, ...values });
const division = (id: number, position: number, name: string, from_age: number): Row => ({ id, tournament_id: 1, position, name, from_age });
const FESTIVAL_CATEGORY = { grade_group_id: null, age_division_id: 1, age_label: "Festival", min_age: 0, max_age: 9, weight_label: "Todos los pesos", max_weight: null };
const CADETE = { grade_group_id: 1, age_division_id: 2, age_label: "Cadete", min_age: 10, max_age: null };
const POOMSAE = { ...CADETE, discipline: "POOMSAE", weight_label: "Todos los pesos", max_weight: null, weight_position: null };

const small = (status = "DRAFT", more: Scene = {}): Scene =>
  scene({
    tournaments: [tournament(1, status, { registration_deadline: null })],
    grade_groups: [group(1, 0, "Única", "KUP_10")],
    age_divisions: [division(1, 0, "Festival", 0), division(2, 1, "Cadete", 10)],
    weight_limits: [limit(1, 2, "MALE", 0, 40)],
    categories: [
      category(1, FESTIVAL_CATEGORY),
      category(2, { ...FESTIVAL_CATEGORY, gender: "FEMALE" }),
      category(3, { ...CADETE, weight_label: "Hasta 40 kg", max_weight: 40, weight_position: 0 }),
      category(4, { ...CADETE, weight_label: "Más de 40 kg", min_weight: 40.1, max_weight: null, weight_position: 1 }),
      category(5, { ...CADETE, gender: "FEMALE", weight_label: "Todos los pesos", max_weight: null, weight_position: 0 }),
      category(6, POOMSAE),
      category(7, { ...POOMSAE, gender: "FEMALE" }),
    ],
    ...more,
  });

const twoGroups = (more: Scene = {}) =>
  small("DRAFT", {
    grade_groups: [group(1, 0, "Básicos", "KUP_10", { poomsae_min_gold: 8, poomsae_min_silver: 7, poomsae_min_bronze: 6 }), group(2, 1, "Medios", "KUP_5"), group(3, 2, "Avanzados", "KUP_1")],
    weight_limits: [],
    categories: [
      category(1, FESTIVAL_CATEGORY),
      category(2, { ...FESTIVAL_CATEGORY, gender: "FEMALE" }),
      ...[1, 2, 3].flatMap((grade_group_id) => [
        category(grade_group_id * 2 + 1, { ...CADETE, grade_group_id, weight_label: "Todos los pesos", max_weight: null, weight_position: 0 }),
        category(grade_group_id * 2 + 2, { ...CADETE, grade_group_id, gender: "FEMALE", weight_label: "Todos los pesos", max_weight: null, weight_position: 0 }),
      ]),
      ...[1, 2, 3].flatMap((grade_group_id) => [category(grade_group_id * 2 + 7, { ...POOMSAE, grade_group_id }), category(grade_group_id * 2 + 8, { ...POOMSAE, grade_group_id, gender: "FEMALE" })]),
    ],
    ...more,
  });

const twoDivisions = small("DRAFT", {
  age_divisions: [division(1, 0, "Festival", 0), division(2, 1, "Cadete", 10), division(3, 2, "Mayores", 18)],
  weight_limits: [],
  categories: [
    category(1, { ...CADETE, max_age: 17, weight_label: "Todos los pesos", max_weight: null, weight_position: 0 }),
    category(2, { ...CADETE, age_division_id: 3, age_label: "Mayores", min_age: 18, weight_label: "Todos los pesos", max_weight: null, weight_position: 0 }),
    category(3, { ...POOMSAE, max_age: 17 }),
    category(4, { ...POOMSAE, age_division_id: 3, age_label: "Mayores", min_age: 18 }),
  ],
});

const only = (values: Partial<Group> = {}): Group => ({ id: 1, name: "Única", from_grade: "kup_10", ...values });
const cadete = (values: Partial<Division> = {}): Division => ({ id: 2, name: "Cadete", from_age: 10, weight_limits: { male: [40], female: [] }, ...values });
const loose = (values: Partial<Division> = {}) => cadete({ weight_limits: NO_LIMITS, ...values });
const sent = (grade_groups: unknown = [only()], age_divisions: unknown = [cadete()], more: object = {}) => ({ grade_groups, age_divisions, ...more });
const basics = (values: Partial<Group> = {}): Group => ({ id: 1, name: "Básicos", from_grade: "kup_10", ...values });
const middles = (values: Partial<Group> = {}): Group => ({ id: 2, name: "Medios", from_grade: "kup_5", ...values });
const advanced = (values: Partial<Group> = {}): Group => ({ id: 3, name: "Avanzados", from_grade: "kup_1", ...values });
const three = (one: Partial<Group> = {}, two: Partial<Group> = {}, last: Partial<Group> = {}) => sent([basics(one), middles(two), advanced(last)], [loose()]);
const shownCategory = (discipline: string, grade_group_name: string | null, gender: string, age_label: string, weight_label = "Todos los pesos") => ({ discipline, grade_group_name, gender, age_label, weight_label });
const festivalPreview = ["male", "female"].map((gender) => shownCategory("sparring", null, gender, "Festival"));
const poomsaePreview = ["male", "female"].map((gender) => shownCategory("poomsae", "Única", gender, "Cadete"));
const maleWeights = (...labels: string[]) => labels.map((label) => shownCategory("sparring", "Única", "male", "Cadete", label));
const femaleWeight = shownCategory("sparring", "Única", "female", "Cadete");
const ONLY_SHOWN = { id: 1, name: "Única", from_grade: "kup_10", to_grade: "dan", ...NO_MINIMUMS };
const FESTIVAL_SHOWN = shownDivision(1, "Festival", 0, 9, [], []);
const SMALL_SHOWN = { grade_groups: [ONLY_SHOWN], age_divisions: [FESTIVAL_SHOWN, shownDivision(2, "Cadete", 10, null, [40], [])] };
const SMALL_PREVIEW = [...festivalPreview, ...maleWeights("Hasta 40 kg", "Más de 40 kg"), femaleWeight, ...poomsaePreview];
const inDraft = "?tournament_id=1";
const categoriesNow = listCategories(inDraft, "admin");

const jumbled = small("IN_PROGRESS", {
  grade_groups: [group(1, 1, "Avanzados", "KUP_4", { poomsae_min_gold: 8.5, poomsae_min_silver: 7.25, poomsae_min_bronze: 6 }), group(2, 0, "Básicos", "KUP_10")],
  age_divisions: [division(1, 2, "Mayores", 18), division(2, 0, "Festival", 0), division(3, 1, "Cadete", 10)],
  weight_limits: [limit(1, 3, "MALE", 1, 45.5), limit(2, 3, "FEMALE", 0, 38), limit(3, 3, "MALE", 0, 40)],
  categories: [],
});
const JUMBLED_SHOWN = {
  grade_groups: [
    { id: 2, name: "Básicos", from_grade: "kup_10", to_grade: "kup_5", ...NO_MINIMUMS },
    { id: 1, name: "Avanzados", from_grade: "kup_4", to_grade: "dan", poomsae_min_gold: 8.5, poomsae_min_silver: 7.25, poomsae_min_bronze: 6 },
  ],
  age_divisions: [
    { id: 2, name: "Festival", from_age: 0, to_age: 9, has_weight_divisions: false, weight_limits: NO_LIMITS },
    { id: 3, name: "Cadete", from_age: 10, to_age: 17, has_weight_divisions: true, weight_limits: { male: [40, 45.5], female: [38] } },
    { id: 1, name: "Mayores", from_age: 18, to_age: null, has_weight_divisions: true, weight_limits: NO_LIMITS },
  ],
};
const ordered = small("IN_PROGRESS", {
  grade_groups: [group(1, 0, "Básicos", "KUP_10"), group(2, 1, "Avanzados", "KUP_4")],
  age_divisions: [division(1, 0, "Festival", 0), division(2, 1, "Cadete", 10), division(3, 2, "Mayores", 18)],
  weight_limits: [limit(1, 2, "MALE", 0, 40), limit(2, 2, "MALE", 1, 45.5), limit(3, 3, "FEMALE", 0, 57)],
});

const seeing: Case[] = [
  {
    id: "structure-01", scene: ordered, request: seeStructure(), status: 200,
    body: {
      grade_groups: [{ id: 1, name: "Básicos", from_grade: "kup_10", to_grade: "kup_5", ...NO_MINIMUMS }, { id: 2, name: "Avanzados", from_grade: "kup_4", to_grade: "dan", ...NO_MINIMUMS }],
      age_divisions: [FESTIVAL_SHOWN, shownDivision(2, "Cadete", 10, 17, [40, 45.5], []), shownDivision(3, "Mayores", 18, null, [], [57])],
    },
  },
  { id: "structure-02", scene: jumbled, request: seeStructure(), status: 200, body: JUMBLED_SHOWN },
  { id: "structure-03", scene: small("FINISHED"), request: seeStructure(), status: 200, body: SMALL_SHOWN },
  { id: "structure-04", scene: small("FINISHED", { weight_limits: [] }), request: seeStructure(), status: 200, body: { age_divisions: [{ has_weight_divisions: false }, { has_weight_divisions: true, weight_limits: NO_LIMITS }] } },
  { id: "structure-05", scene: small(), request: seeStructure(99, "admin"), status: 404, body: NO_TOURNAMENT },
  { id: "structure-06", scene: small(), request: seeStructure(), status: 404, body: NO_TOURNAMENT },
  { id: "structure-07", scene: small(), request: seeStructure(1, "chief"), status: 200, body: SMALL_SHOWN },
];

const rejected = (id: string, body: unknown, text: string, from = twoGroups()): Case => ({ id, scene: from, request: replaceStructure(body), status: 422, body: detail(text) });
const LAST_GROUP = "El último grupo («Avanzados») no se puede quitar: tiene que seguir último, con su id";
const DRAFT_ONLY = detail("La estructura de categorías solo se cambia con el torneo en preparación");
const NO_GROUPS = "Tiene que haber al menos un grupo de grado";
const FIRST_AGE = "La primera división de edad tiene que empezar en 10 (Festival llega hasta 9)";
const FIRST_GRADE = "El primer grupo de grado tiene que empezar en 10mo Kup";
const RISING = "tienen que ser positivos, de menor a mayor y sin repetir";
const NOT_AN_OBJECT = "Tiene que ser un objeto JSON";
const weights = (count: number) => Array.from({ length: count }, (_, index) => index + 20);
const longName = `${"x".repeat(60)} `;
const twoStructures = twoGroups({
  tournaments: [tournament(1, "DRAFT", { registration_deadline: null }), tournament(2, "DRAFT", { registration_deadline: null })],
  grade_groups: [...twoGroups().grade_groups!, { ...group(4, 0, "Ajeno", "KUP_10"), tournament_id: 2 }],
});
const GRADES = ["kup_10", "kup_9", "kup_8", "kup_7", "kup_6", "kup_5", "kup_4", "kup_3", "kup_2", "kup_1", "dan"];
const quoted = GRADES.map((grade) => `'${grade}'`);
const gradesJoinedWith = (joiner: string) => `${quoted.slice(0, -1).join(", ")} ${joiner} 'dan'`;
const compact = { grade_groups: [{ name: "Color", from_grade: "kup_10" }, { id: 3, name: "Negro", from_grade: "dan" }], age_divisions: [{ name: "Todos", from_age: 10, weight_limits: { male: [50], female: [] } }] };

const replacing: Case[] = [
  {
    id: "replace-01", scene: small(), request: replaceStructure(sent()), status: 200, body: { ...SMALL_SHOWN, categories: SMALL_PREVIEW },
    after: { weight_limits: { 2: { age_division_id: 2, gender: "MALE", position: 0, upper_limit: 40 } }, categories: { 1: { age_label: "Festival" }, 7: { discipline: "POOMSAE", gender: "FEMALE" } } },
  },
  {
    id: "replace-02", scene: small(), before: [replaceStructure(sent(undefined, [cadete({ weight_limits: { male: [40, 45], female: [] } })]))], request: categoriesNow, status: 200,
    body: [{ id: 1 }, { id: 2 }, { id: 3, weight_label: "Hasta 40 kg" }, { id: 4, weight_label: "40.1–45 kg", min_weight: 40.1, max_weight: 45 }, { id: 5 }, { id: 6 }, { id: 7 }, { id: 8, gender: "male", weight_label: "Más de 45 kg", min_weight: 45.1, max_weight: null }],
  },
  {
    id: "replace-03", scene: small(), request: replaceStructure(sent(undefined, [cadete({ weight_limits: { male: [35.5, 40], female: [] } })])), status: 200,
    body: { categories: [...festivalPreview, ...maleWeights("Hasta 35.5 kg", "35.6–40 kg"), femaleWeight, ...poomsaePreview, ...maleWeights("Más de 40 kg")] },
    after: { categories: { 3: { max_weight: 35.5, min_weight: null }, 4: { min_weight: 35.6, max_weight: 40 }, 8: { min_weight: 40.1, max_weight: null, weight_position: 2 } } },
  },
  {
    id: "replace-04", scene: small(), before: [replaceStructure(sent(undefined, [loose()]))], request: categoriesNow, status: 200,
    body: [{ id: 1 }, { id: 2 }, { id: 3, weight_label: "Todos los pesos", min_weight: null, max_weight: null }, { id: 5 }, { id: 6 }, { id: 7 }],
  },
  {
    id: "replace-05", scene: small(), before: [replaceStructure(sent([{ name: "Nuevos", from_grade: "kup_10" }, only({ from_grade: "kup_3" })], [loose()]))], request: categoriesNow, status: 200,
    body: [
      { id: 1 }, { id: 2 }, { id: 3, grade_group_name: "Única" }, { id: 5 }, { id: 6 }, { id: 7 }, { id: 8, name: "Nuevos · Cadete · Masculino · Todos los pesos", grade_group_id: 2 }, { id: 9, gender: "female" },
      { id: 10, name: "Poomsae · Nuevos · Cadete · Masculino" }, { id: 11, name: "Poomsae · Nuevos · Cadete · Femenino" },
    ],
  },
  { id: "replace-06", scene: twoGroups(), before: [replaceStructure(sent([basics(), advanced()], [loose()]))], request: categoriesNow, status: 200, body: [1, 2, 3, 4, 7, 8, 9, 10, 13, 14].map((id) => ({ id })) },
  {
    id: "replace-07", scene: small(), before: [replaceStructure(sent(undefined, [cadete(), { name: "Mayores", from_age: 18, weight_limits: NO_LIMITS }]))], request: categoriesNow, status: 200,
    body: [{ id: 1 }, { id: 2 }, { id: 3, min_age: 10, max_age: 17 }, { id: 4 }, { id: 5 }, { id: 6, max_age: 17 }, { id: 7 }, { id: 8, age_label: "Mayores", min_age: 18, max_age: null, gender: "male" }, { id: 9 }, { id: 10, discipline: "poomsae" }, { id: 11 }],
  },
  { id: "replace-08", scene: twoDivisions, before: [replaceStructure(sent(undefined, [loose()]))], request: listCategories("?tournament_id=1&gender=male", "admin"), status: 200, body: [{ id: 1, max_age: null }, { id: 3, max_age: null }, { id: 5, age_label: "Festival" }] },
  {
    id: "replace-09", scene: small(), before: [replaceStructure(sent([only({ name: " Todos " })], [cadete({ name: "Menores  " })]))], request: categoriesNow, status: 200,
    body: [{ id: 1 }, { id: 2 }, { id: 3, name: "Todos · Menores · Masculino · Hasta 40 kg", age_label: "Menores", grade_group_name: "Todos" }, { id: 4 }, { id: 5 }, { id: 6 }, { id: 7 }],
    after: { grade_groups: { 1: { name: "Todos" } }, age_divisions: { 2: { name: "Menores" } } },
  },
  {
    id: "replace-10", scene: twoGroups(), request: replaceStructure(sent([middles({ from_grade: "kup_10" }), basics({ from_grade: "kup_5" }), advanced()], [loose()])), status: 200,
    body: { grade_groups: [{ id: 2, name: "Medios", from_grade: "kup_10", to_grade: "kup_6" }, { id: 1, name: "Básicos", from_grade: "kup_5", to_grade: "kup_2" }, { id: 3 }], categories: [...festivalPreview, ...["sparring", "poomsae"].flatMap((discipline) => ["Básicos", "Medios", "Avanzados"].flatMap((name) => ["male", "female"].map((gender) => shownCategory(discipline, name, gender, "Cadete"))))] },
    after: { grade_groups: { 1: { position: 1 }, 2: { position: 0 } }, categories: { 3: { grade_group_id: 1 }, 5: { grade_group_id: 2 } } },
  },
  {
    id: "replace-11", scene: small("DRAFT", { categories: small().categories!.map((row) => (row.id === 3 ? { ...row, area_id: 2, rounds_to_win: 3 } : row)) }),
    request: replaceStructure(sent(undefined, [cadete({ weight_limits: { male: [42], female: [] } })])), status: 200, body: {}, after: { categories: { 3: { area_id: 2, rounds_to_win: 3, max_weight: 42 } } },
  },
  { id: "replace-12", scene: twoGroups(), request: replaceStructure(three({ poomsae_min_gold: 9 })), status: 200, body: { grade_groups: [{ poomsae_min_gold: 9, poomsae_min_silver: null, poomsae_min_bronze: null }, {}, {}] }, after: { grade_groups: { 1: { poomsae_min_gold: 9, poomsae_min_silver: null, poomsae_min_bronze: null } } } },
  { id: "replace-13", scene: small(), before: [replaceStructure(sent([only({ name: "Otra" })], [loose({ id: null, name: "Nueva" })]), { query: "?validate_only=true" })], request: seeStructure(1, "admin"), status: 200, body: SMALL_SHOWN, after: { categories: { 3: { age_label: "Cadete" } } } },
  {
    id: "replace-14", scene: small(), request: replaceStructure(sent(undefined, [loose(), { name: "Mayores", from_age: 18, weight_limits: NO_LIMITS }]), { query: "?validate_only=true" }), status: 200,
    body: {
      grade_groups: [ONLY_SHOWN], age_divisions: [FESTIVAL_SHOWN, shownDivision(2, "Cadete", 10, 17, [], []), shownDivision(3, "Mayores", 18, null, [], [])],
      categories: [...festivalPreview, ...maleWeights("Todos los pesos"), femaleWeight, ...poomsaePreview, ...["sparring", "poomsae"].flatMap((discipline) => ["male", "female"].map((gender) => shownCategory(discipline, "Única", gender, "Mayores")))],
    },
    after: { weight_limits: { 1: { upper_limit: 40 } }, categories: { 4: { weight_label: "Más de 40 kg" } } },
  },
  { id: "replace-15", scene: small(), before: [replaceStructure(sent([only({ name: "Otra" })]), { query: "?validate_only=false" })], request: seeStructure(1, "admin"), status: 200, body: { grade_groups: [{ name: "Otra" }] } },
  {
    id: "replace-16", scene: {}, before: [createTournament({ name: "Copa", date: "2026-12-20", location: "Oruro" }), createTournament({ name: "Otra", date: "2026-12-20", location: "Oruro" }), replaceStructure(compact)], request: listCategories("?gender=male", "admin"), status: 200,
    body: [{ id: 1, name: "Festival · Masculino · Todos los pesos" }, ...INITIAL_CATEGORY_NAMES.flatMap((name, index) => (name.includes("Masculino") ? [{ id: index + 243, name, tournament_id: 2 }] : [])), ...["Color · Todos · Masculino · Hasta 50 kg", "Color · Todos · Masculino · Más de 50 kg", "Negro · Todos · Masculino · Hasta 50 kg", "Negro · Todos · Masculino · Más de 50 kg", "Poomsae · Color · Todos · Masculino", "Poomsae · Negro · Todos · Masculino"].map((name) => ({ tournament_id: 1, name }))],
  },
  { id: "replace-17", scene: small(), request: replaceStructure(sent([]), { id: 99 }), status: 404, body: NO_TOURNAMENT },
  { id: "replace-18", scene: small("REGISTRATION_OPEN"), request: replaceStructure(sent([])), status: 409, body: DRAFT_ONLY },
  { id: "replace-19", scene: small("REGISTRATION_OPEN"), request: replaceStructure(sent([]), { query: "?validate_only=true" }), status: 409, body: DRAFT_ONLY },
  rejected("replace-20", sent([], []), NO_GROUPS),
  rejected("replace-21", three({ name: "  " }), "Hay grupos de grado sin nombre"),
  rejected("replace-22", three({}, { name: " Básicos " }), "Hay grupos de grado con el mismo nombre: Básicos"),
  rejected("replace-23", sent([basics(), middles(), { name: " Medios", from_grade: "kup_3" }, { name: "Básicos", from_grade: "kup_2" }, advanced()], [loose()]), "Hay grupos de grado con el mismo nombre: Básicos, Medios"),
  { id: "replace-24", scene: twoGroups(), request: replaceStructure(three({}, { name: "básicos" })), status: 200, body: { grade_groups: [{ name: "Básicos" }, { name: "básicos" }, {}] } },
  rejected("replace-25", three({}, { id: 1 }), "Hay grupos de grado repetidos"),
  rejected("replace-26", three({ id: 100 }, { id: 4 }), "Estos ids de grupos de grado no son de este torneo: 4, 100", twoStructures),
  rejected("replace-27", three({ from_grade: "kup_9" }), FIRST_GRADE),
  rejected("replace-28", three({}, { name: " Medios ", from_grade: "kup_1" }), "El grupo «Avanzados» tiene que empezar en un grado mayor que « Medios »"),
  rejected("replace-29", three({}, { poomsae_min_gold: 7, poomsae_min_silver: 8 }), "Los mínimos de poomsae de «Medios» no pueden ir de menor a mayor: oro, plata y bronce"),
  rejected("replace-30", three({}, { poomsae_min_gold: 7, poomsae_min_bronze: 8 }), "Los mínimos de poomsae de «Medios» no pueden ir de menor a mayor: oro, plata y bronce"),
  { id: "replace-31", scene: twoGroups(), request: replaceStructure(three({}, { poomsae_min_gold: 7.5, poomsae_min_silver: 7.5, poomsae_min_bronze: 7.5 })), status: 200, body: { grade_groups: [{}, { poomsae_min_gold: 7.5, poomsae_min_silver: 7.5, poomsae_min_bronze: 7.5 }, {}] } },
  rejected("replace-32", sent([basics(), middles()], [loose()]), LAST_GROUP),
  rejected("replace-33", three({}, {}, { id: null, name: "Otro" }), LAST_GROUP),
  rejected("replace-34", sent([basics(), middles(), advanced()], []), "Tiene que haber al menos una división de edad después de Festival"),
  rejected("replace-35", sent(undefined, [loose({ name: "" })]), "Hay divisiones de edad sin nombre", small()),
  rejected("replace-36", sent(undefined, [loose(), { ...loose(), id: null, from_age: 15 }]), "Hay divisiones de edad con el mismo nombre: Cadete", small()),
  rejected("replace-37", sent(undefined, [loose({ name: " FESTIVAL " })]), "Festival es fijo: no se envía en la estructura", small()),
  rejected("replace-38", sent(undefined, [loose(), loose({ name: "Mayores", from_age: 18 })]), "Hay divisiones de edad repetidos", small()),
  rejected("replace-39", sent(undefined, [loose({ id: 1 })]), "Estos ids de divisiones de edad no son de este torneo: 1", small()),
  rejected("replace-40", sent(undefined, [loose({ from_age: 11 })]), FIRST_AGE, small()),
  rejected("replace-41", sent(undefined, [loose({ from_age: 9 })]), FIRST_AGE, small()),
  rejected("replace-42", sent(undefined, [loose(), loose({ id: null, name: "Mayores" })]), "La división «Mayores» tiene que empezar en una edad mayor que «Cadete»", small()),
  rejected("replace-43", sent(undefined, [cadete({ weight_limits: { male: [0, 40], female: [] } })]), `Los pesos masculinos de «Cadete» ${RISING}`, small()),
  rejected("replace-44", sent(undefined, [cadete({ weight_limits: { male: [40], female: [30, 30] } })]), `Los pesos femeninos de «Cadete» ${RISING}`, small()),
  rejected("replace-45", sent(undefined, [cadete({ weight_limits: { male: [40, 35], female: [40, 35] } })]), `Los pesos masculinos de «Cadete» ${RISING}`, small()),
  rejected("replace-46", three({ poomsae_min_gold: 7, poomsae_min_silver: 8 }, {}, { from_grade: "kup_5" }), "El grupo «Avanzados» tiene que empezar en un grado mayor que «Medios»"),
  rejected("replace-47", sent([basics()], []), LAST_GROUP),
  { id: "replace-48", scene: small(), request: replaceStructure(sent(undefined, [cadete({ weight_limits: { male: weights(30), female: [] } })])), status: 200, body: { age_divisions: [{}, { weight_limits: { male: weights(30) } }] } },
  { id: "replace-49", scene: small(), request: replaceStructure(sent(undefined, [cadete({ weight_limits: { male: weights(31), female: [] } })])), status: 422, body: problems(inBody("too_long", ["age_divisions", 0, "weight_limits", "male"], "Puede tener hasta 30 elementos", weights(31), { field_type: "List", max_length: 30, actual_length: 31 })) },
  { id: "replace-50", scene: small(), request: replaceStructure(sent([only({ name: longName })])), status: 422, body: problems(inBody("string_too_long", ["grade_groups", 0, "name"], "Puede tener hasta 60 caracteres", longName, { max_length: 60 })) },
  { id: "replace-51", scene: small(), request: replaceStructure(sent(undefined, [loose(), loose({ id: null, name: "Mayores", from_age: 120 })])), status: 200, body: { age_divisions: [{}, { to_age: 119 }, { from_age: 120, to_age: null }] } },
  { id: "replace-52", scene: small(), request: replaceStructure(sent(undefined, [loose({ from_age: 121 })])), status: 422, body: problems(above(["age_divisions", 0, "from_age"], 120, 121)) },
  { id: "replace-53", scene: small(), request: replaceStructure(sent([only({ from_grade: "KUP_10" })])), status: 422, body: problems(inBody("enum", ["grade_groups", 0, "from_grade"], `Tiene que ser uno de: ${gradesJoinedWith("o")}`, "KUP_10", { expected: gradesJoinedWith("or") })) },
  { id: "replace-54", scene: small(), request: replaceStructure(sent(undefined, [cadete({ weight_limits: { male: [] } })])), status: 422, body: problems(missing(["age_divisions", 0, "weight_limits", "female"], { male: [] })) },
  { id: "replace-55", scene: small(), request: replaceStructure(sent(undefined, [cadete({ weight_limits: null })])), status: 422, body: problems(inBody("model_attributes_type", ["age_divisions", 0, "weight_limits"], NOT_AN_OBJECT, null)) },
  {
    id: "replace-56", scene: small(), request: replaceStructure(sent([5, null, {}])), status: 422,
    body: problems(inBody("model_attributes_type", ["grade_groups", 0], NOT_AN_OBJECT, 5), inBody("model_attributes_type", ["grade_groups", 1], NOT_AN_OBJECT, null), missing(["grade_groups", 2, "name"], {}), missing(["grade_groups", 2, "from_grade"], {})),
  },
  { id: "replace-57", scene: small(), request: replaceStructure({ grade_groups: 5 }), status: 422, body: problems(inBody("list_type", "grade_groups", "Tiene que ser una lista", 5), missing("age_divisions", { grade_groups: 5 })) },
  { id: "replace-58", scene: small(), request: replaceStructure(sent([{ ...only(), to_grade: "kup_9" }], [{ ...cadete(), has_weight_divisions: false }], { categories: [] })), status: 200, body: SMALL_SHOWN },
  { id: "replace-59", scene: small(), request: replaceStructure(sent(), { who: "table" }), status: 403, body: FORBIDDEN },
  { id: "replace-60", scene: small(), request: replaceStructure(sent(), { who: null }), status: 401, body: MISSING_TOKEN, headers: CHALLENGE },
  { id: "replace-61", scene: small(), request: replaceStructure(sent([only({ id: 2147483648 })])), status: 422, body: problems(above(["grade_groups", 0, "id"], 2147483647, 2147483648)) },
  { id: "replace-62", scene: small(), request: replaceStructure(sent(undefined, [loose({ from_age: -2147483649 })])), status: 422, body: problems(below(["age_divisions", 0, "from_age"], -2147483648, -2147483649)) },
  { id: "replace-63", scene: small(), request: replaceStructure(sent(undefined, [cadete({ weight_limits: { male: [100000.5], female: [] } })])), status: 200, body: { categories: [...festivalPreview, ...maleWeights("Hasta 100000.5 kg", "Más de 100000.5 kg"), femaleWeight, ...poomsaePreview] } },
  rejected("replace-64", sent([only({ from_grade: "kup_9" })], [loose({ name: "" })]), FIRST_GRADE, small()),
  { id: "replace-65", scene: small(), request: replaceStructure(sent(undefined, [cadete({ weight_limits: { male: [0.1, 0.2], female: [] } })])), status: 200, body: { categories: [...festivalPreview, ...maleWeights("Hasta 0.1 kg", "0.2–0.2 kg"), femaleWeight, ...poomsaePreview, ...maleWeights("Más de 0.2 kg")] } },
  rejected("replace-66", sent(undefined, [loose({ name: "Festival" }), loose({ name: "Mayores", from_age: 18 })]), "Festival es fijo: no se envía en la estructura", small()),
  rejected("replace-67", three({ from_grade: "kup_5" }), FIRST_GRADE),
  rejected("replace-68", three({ id: 100, from_grade: "kup_9" }), "Estos ids de grupos de grado no son de este torneo: 100"),
  rejected("replace-69", sent([advanced({ from_grade: "kup_10" }), basics({ from_grade: "kup_5" })], [loose()]), LAST_GROUP),
  rejected("replace-70", three({}, { id: 1, name: "Básicos" }), "Hay grupos de grado con el mismo nombre: Básicos"),
  rejected("replace-71", sent([basics({ poomsae_min_gold: 7, poomsae_min_silver: 8 })], [loose()]), "Los mínimos de poomsae de «Básicos» no pueden ir de menor a mayor: oro, plata y bronce"),
  rejected("replace-72", sent(undefined, [loose({ id: 100, from_age: 11 })]), "Estos ids de divisiones de edad no son de este torneo: 100", small()),
  rejected("replace-73", sent(undefined, [loose({ from_age: 11 }), loose({ id: null, name: "Mayores", from_age: 11 })]), FIRST_AGE, small()),
  rejected("replace-74", sent(undefined, [cadete({ weight_limits: { male: [40, 35], female: [] } }), loose({ id: null, name: "Mayores" })]), "La división «Mayores» tiene que empezar en una edad mayor que «Cadete»", small()),
  rejected("replace-75", three({ id: 0 }), "Estos ids de grupos de grado no son de este torneo: 0"),
  rejected("replace-76", sent(undefined, [loose({ id: -1 })]), "Estos ids de divisiones de edad no son de este torneo: -1", small()),
];

export const structure = [...seeing, ...replacing];
