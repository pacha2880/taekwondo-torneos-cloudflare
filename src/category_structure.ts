import { IS_FESTIVAL_IN_SQL } from "./festival";
import { shownOption } from "./stored_values";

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

const GRADES = ["KUP_10", "KUP_9", "KUP_8", "KUP_7", "KUP_6", "KUP_5", "KUP_4", "KUP_3", "KUP_2", "KUP_1", "DAN"];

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
