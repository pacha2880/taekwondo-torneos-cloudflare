import { isGradeWithin, readGradeGroups } from "./category_structure";

type Limits = { gender: string; min_age: number; max_age: number | null; min_weight: number | null; max_weight: number | null };
type StoredRequirements = Limits & { tournament_id: number; tournament_date: string; grade_group_id: number | null };
type Requirements = Limits & { tournament_date: string; grades: { from_grade: string; to_grade: string } | null };
type Candidate = { gender: string; birth_date: string; grade: string; weight_kg: number };

const yearOf = (date: string) => Number(date.slice(0, 4));

const isBetween = (value: number, minimum: number | null, maximum: number | null) => (minimum === null || value >= minimum) && (maximum === null || value <= maximum);

export function readRequirements(sql: SqlStorage, categoryId: number): Requirements {
  const { tournament_id, grade_group_id, ...requirements } = sql
    .exec<StoredRequirements>(
      `SELECT tournament_id, tournaments.date AS tournament_date, gender, min_age, max_age, min_weight, max_weight, grade_group_id
      FROM categories JOIN tournaments ON tournaments.id = tournament_id
      WHERE categories.id = ?`,
      categoryId,
    )
    .one();
  const grades = grade_group_id === null ? null : readGradeGroups(sql, tournament_id).find(({ id }) => id === grade_group_id)!;
  return { ...requirements, grades };
}

export function isEligible({ gender, birth_date, grade, weight_kg }: Candidate, requirements: Requirements) {
  const { tournament_date, grades, min_age, max_age, min_weight, max_weight } = requirements;
  return (
    gender === requirements.gender &&
    isBetween(weight_kg, min_weight, max_weight) &&
    isBetween(yearOf(tournament_date) - yearOf(birth_date), min_age, max_age) &&
    (grades === null || isGradeWithin(grade, grades))
  );
}
