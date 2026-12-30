import { IS_FESTIVAL_IN_SQL } from "./festival";
import { shownOption, storedOption } from "./stored_values";

type GradeGroup = {
  id: number;
  name: string;
  from_grade: string;
  poomsae_min_gold: number | null;
  poomsae_min_silver: number | null;
  poomsae_min_bronze: number | null;
};
type AgeDivision = { id: number; name: string; from_age: number; is_festival: number };
type WeightLimit = { age_division_id: number; gender: string; upper_limit: number };

export const GRADES = ["KUP_10", "KUP_9", "KUP_8", "KUP_7", "KUP_6", "KUP_5", "KUP_4", "KUP_3", "KUP_2", "KUP_1", "DAN"];

export const SHOWN_GRADES = GRADES.map(shownOption);

const lastGradeBefore = (next: GradeGroup | undefined) => GRADES.at(next ? GRADES.indexOf(next.from_grade) - 1 : -1)!;

const lastAgeBefore = (next: AgeDivision | undefined) => (next ? next.from_age - 1 : null);

export const isGradeWithin = (grade: string, { from_grade, to_grade }: { from_grade: string; to_grade: string }) =>
  GRADES.indexOf(grade) >= GRADES.indexOf(from_grade) && GRADES.indexOf(grade) <= GRADES.indexOf(to_grade);

export function readGradeGroups(sql: SqlStorage, tournamentId: number) {
  const groups = sql
    .exec<GradeGroup>(
      "SELECT id, name, from_grade, poomsae_min_gold, poomsae_min_silver, poomsae_min_bronze FROM grade_groups WHERE tournament_id = ? ORDER BY position",
      tournamentId,
    )
    .toArray();
  return groups.map((group, position) => ({ ...group, to_grade: lastGradeBefore(groups[position + 1]) }));
}

function readAgeDivisions(sql: SqlStorage, tournamentId: number) {
  const divisions = sql
    .exec<AgeDivision>(`SELECT id, name, from_age, ${IS_FESTIVAL_IN_SQL} AS is_festival FROM age_divisions WHERE tournament_id = ? ORDER BY position`, tournamentId)
    .toArray();
  const limits = sql
    .exec<WeightLimit>(
      "SELECT age_division_id, gender, upper_limit FROM weight_limits WHERE age_division_id IN (SELECT value FROM json_each(?)) ORDER BY position",
      JSON.stringify(divisions.map(({ id }) => id)),
    )
    .toArray();
  const limitsOf = (divisionId: number, gender: string) => limits.filter((limit) => limit.age_division_id === divisionId && limit.gender === gender).map(({ upper_limit }) => upper_limit);
  return divisions.map(({ is_festival, ...division }, position) => ({
    ...division,
    to_age: lastAgeBefore(divisions[position + 1]),
    has_weight_divisions: is_festival === 0,
    weight_limits: { male: limitsOf(division.id, "MALE"), female: limitsOf(division.id, "FEMALE") },
  }));
}

export const readStructure = (sql: SqlStorage, tournamentId: number) => ({
  grade_groups: readGradeGroups(sql, tournamentId),
  age_divisions: readAgeDivisions(sql, tournamentId),
});

export const showStructure = ({ grade_groups, age_divisions }: ReturnType<typeof readStructure>) => ({
  grade_groups: grade_groups.map((group) => ({ ...group, from_grade: shownOption(group.from_grade), to_grade: shownOption(group.to_grade) })),
  age_divisions,
});

export const GENDERS = ["male", "female"] as const;

export function saveWeightLimits(sql: SqlStorage, divisions: { id: number; weight_limits: { male: number[]; female: number[] } }[]) {
  const limits = divisions.flatMap(({ id, weight_limits }) =>
    GENDERS.flatMap((gender) => weight_limits[gender].map((upper_limit, position) => ({ age_division_id: id, gender: storedOption(gender), position, upper_limit }))),
  );
  sql.exec(
    `INSERT INTO weight_limits (age_division_id, gender, position, upper_limit)
    SELECT value ->> 'age_division_id', value ->> 'gender', value ->> 'position', value ->> 'upper_limit' FROM json_each(?) ORDER BY key`,
    JSON.stringify(limits),
  );
}

const ANY_WEIGHT = { min_weight: null, max_weight: null, weight_label: "Todos los pesos" };

const weightJustAbove = (limit: number) => (Math.round(limit * 10) + 1) / 10;

function weightRanges(limits: number[]) {
  if (!limits.length) return [{ weight_position: 0, ...ANY_WEIGHT }];
  return [...limits, null].map((max_weight, weight_position) => {
    const previousLimit = limits[weight_position - 1];
    if (previousLimit === undefined) return { weight_position, min_weight: null, max_weight, weight_label: `Hasta ${max_weight} kg` };
    const min_weight = weightJustAbove(previousLimit);
    return { weight_position, min_weight, max_weight, weight_label: max_weight === null ? `Más de ${previousLimit} kg` : `${min_weight}–${max_weight} kg` };
  });
}

type StructuralCategory = {
  discipline: string;
  gender: string;
  grade_group_id: number | null;
  age_division_id: number;
  weight_position: number | null;
};

function categoriesOf({ grade_groups, age_divisions }: ReturnType<typeof readStructure>) {
  const groupIds = grade_groups.map(({ id }) => id);
  const categoriesIn = (discipline: string, divisions: typeof age_divisions, rangesOf: (limits: number[]) => { weight_position: number | null }[]) =>
    divisions.flatMap(({ id, name, from_age, to_age, has_weight_divisions, weight_limits }) =>
      (has_weight_divisions ? groupIds : [null]).flatMap((grade_group_id) =>
        GENDERS.flatMap((gender) =>
          rangesOf(weight_limits[gender]).map((range) => ({
            discipline,
            gender: storedOption(gender),
            age_label: name,
            min_age: from_age,
            max_age: to_age,
            grade_group_id,
            age_division_id: id,
            ...range,
          })),
        ),
      ),
    );
  const divisionsWithPoomsae = age_divisions.filter(({ has_weight_divisions }) => has_weight_divisions);
  return [...categoriesIn("SPARRING", age_divisions, weightRanges), ...categoriesIn("POOMSAE", divisionsWithPoomsae, () => [{ weight_position: null, ...ANY_WEIGHT }])];
}

const structuralPlace = ({ discipline, gender, grade_group_id, age_division_id, weight_position }: StructuralCategory) =>
  JSON.stringify([discipline, gender, grade_group_id, age_division_id, weight_position]);

export function adjustCategories(sql: SqlStorage, tournamentId: number) {
  const saved = sql
    .exec<StructuralCategory & { id: number }>("SELECT id, discipline, gender, grade_group_id, age_division_id, weight_position FROM categories WHERE tournament_id = ?", tournamentId)
    .toArray();
  const savedIds = new Map(saved.map(({ id, ...category }) => [structuralPlace(category), id]));
  const wanted = categoriesOf(readStructure(sql, tournamentId)).map((category) => ({ ...category, id: savedIds.get(structuralPlace(category)) }));
  const kept = wanted.filter(({ id }) => id !== undefined);
  const missing = wanted.filter(({ id }) => id === undefined);

  sql.exec(
    "DELETE FROM categories WHERE tournament_id = ? AND id NOT IN (SELECT value FROM json_each(?))",
    tournamentId,
    JSON.stringify(kept.map(({ id }) => id)),
  );
  sql.exec(
    `UPDATE categories SET age_label = value ->> 'age_label', min_age = value ->> 'min_age', max_age = value ->> 'max_age',
      weight_label = value ->> 'weight_label', min_weight = value ->> 'min_weight', max_weight = value ->> 'max_weight'
    FROM json_each(?) WHERE categories.id = value ->> 'id'`,
    JSON.stringify(kept),
  );
  sql.exec(
    `INSERT INTO categories (tournament_id, discipline, gender, age_label, min_age, max_age, weight_label, min_weight, max_weight, rounds_to_win, grade_group_id, age_division_id, weight_position)
    SELECT ?, value ->> 'discipline', value ->> 'gender', value ->> 'age_label', value ->> 'min_age', value ->> 'max_age', value ->> 'weight_label', value ->> 'min_weight', value ->> 'max_weight',
      2, value ->> 'grade_group_id', value ->> 'age_division_id', value ->> 'weight_position'
    FROM json_each(?) ORDER BY key`,
    tournamentId,
    JSON.stringify(missing),
  );
}
