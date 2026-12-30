import { isGradeWithin, readGradeGroups } from "./category_structure";

type Limits = { gender: string; min_age: number; max_age: number | null; min_weight: number | null; max_weight: number | null };
type CategoryLimits = Limits & { id: number; discipline: string; grade_group_id: number | null };
type Requirements = Limits & { tournament_date: string; grades: { from_grade: string; to_grade: string } | null };
type Tournament = { id: number; date: string };
type Candidate = { gender: string; birth_date: string; grade: string; weight_kg: number };

const yearOf = (date: string) => Number(date.slice(0, 4));

const isBetween = (value: number, minimum: number | null, maximum: number | null) => (minimum === null || value >= minimum) && (maximum === null || value <= maximum);

const LIMITS = "SELECT id, discipline, gender, min_age, max_age, min_weight, max_weight, grade_group_id FROM categories";

function completeRequirements(sql: SqlStorage, { id, date }: Tournament, categories: CategoryLimits[]) {
  const groupById = new Map(readGradeGroups(sql, id).map((group) => [group.id, group]));
  return categories.map((category) => ({ ...category, tournament_date: date, grades: category.grade_group_id === null ? null : groupById.get(category.grade_group_id)! }));
}

export function readRequirements(sql: SqlStorage, categoryId: number): Requirements {
  const tournament = sql.exec<Tournament>("SELECT tournaments.id, date FROM categories JOIN tournaments ON tournaments.id = tournament_id WHERE categories.id = ?", categoryId).one();
  return completeRequirements(sql, tournament, sql.exec<CategoryLimits>(`${LIMITS} WHERE id = ?`, categoryId).toArray())[0]!;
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

export function findEligibleCategories(sql: SqlStorage, candidate: Candidate, tournament: Tournament) {
  const categories = sql.exec<CategoryLimits>(`${LIMITS} WHERE tournament_id = ?`, tournament.id).toArray();
  return completeRequirements(sql, tournament, categories).filter((requirements) => isEligible(candidate, requirements));
}
