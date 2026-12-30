import { isGradeWithin, readGradeGroups } from "./category_structure";
import { Problem } from "./problems";

type WeightLimits = { min_weight: number | null; max_weight: number | null };
type Limits = WeightLimits & { gender: string; age_label: string; min_age: number; max_age: number | null };
type CategoryLimits = Limits & { id: number; discipline: string; grade_group_id: number | null };
type Requirements = Limits & { tournament_date: string; grades: { name: string; from_grade: string; to_grade: string } | null };
type Tournament = { id: number; date: string };
type Candidate = { gender: string; birth_date: string; grade: string; weight_kg: number };

const yearOf = (date: string) => Number(date.slice(0, 4));

const isBelow = (value: number, minimum: number | null) => minimum !== null && value < minimum;

const isAbove = (value: number, maximum: number | null) => maximum !== null && value > maximum;

export const isWeightWithin = (weight: number, { min_weight, max_weight }: WeightLimits) => !isBelow(weight, min_weight) && !isAbove(weight, max_weight);

const LIMITS = "SELECT id, discipline, gender, age_label, min_age, max_age, min_weight, max_weight, grade_group_id FROM categories";

function completeRequirements(sql: SqlStorage, { id, date }: Tournament, categories: CategoryLimits[]) {
  const groupById = new Map(readGradeGroups(sql, id).map((group) => [group.id, group]));
  return categories.map((category) => ({ ...category, tournament_date: date, grades: category.grade_group_id === null ? null : groupById.get(category.grade_group_id)! }));
}

export function readRequirements(sql: SqlStorage, categoryId: number): Requirements {
  const tournament = sql.exec<Tournament>("SELECT tournaments.id, date FROM categories JOIN tournaments ON tournaments.id = tournament_id WHERE categories.id = ?", categoryId).one();
  return completeRequirements(sql, tournament, sql.exec<CategoryLimits>(`${LIMITS} WHERE id = ?`, categoryId).toArray())[0]!;
}

function findMismatch({ gender, birth_date, grade, weight_kg }: Candidate, requirements: Requirements) {
  const { tournament_date, grades, age_label, min_age, max_age, min_weight } = requirements;
  const age = yearOf(tournament_date) - yearOf(birth_date);
  if (gender !== requirements.gender) return "El género del atleta no coincide con el de la categoría";
  if (!isWeightWithin(weight_kg, requirements)) return `El peso del atleta es ${isBelow(weight_kg, min_weight) ? "menor al mínimo" : "mayor al máximo"} de la categoría`;
  if (isBelow(age, min_age) || isAbove(age, max_age))
    return `La edad del atleta (${age}) no corresponde a la categoría (${age_label}: ${max_age === null ? `${min_age} años o más` : `${min_age} a ${max_age} años`})`;
  if (grades !== null && !isGradeWithin(grade, grades)) return `El grado del atleta no corresponde al grupo «${grades.name}» de la categoría`;
  return null;
}

export const isEligible = (candidate: Candidate, requirements: Requirements) => findMismatch(candidate, requirements) === null;

export function requireEligible(sql: SqlStorage, candidate: Candidate, categoryId: number) {
  const mismatch = findMismatch(candidate, readRequirements(sql, categoryId));
  if (mismatch !== null) throw new Problem(422, mismatch);
}

export function findEligibleCategories(sql: SqlStorage, candidate: Candidate, tournament: Tournament) {
  const categories = sql.exec<CategoryLimits>(`${LIMITS} WHERE tournament_id = ?`, tournament.id).toArray();
  return completeRequirements(sql, tournament, categories).filter((requirements) => isEligible(candidate, requirements));
}
