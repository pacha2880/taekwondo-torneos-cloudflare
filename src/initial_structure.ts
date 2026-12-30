import { saveWeightLimits } from "./category_structure";

const GRADE_GROUPS = [
  { name: "Principiantes", from_grade: "KUP_10" },
  { name: "Novatos", from_grade: "KUP_5" },
  { name: "Avanzados", from_grade: "KUP_1" },
];

const INFANTIL_LIMITS = [26, 29, 32, 35, 38, 41, 44, 47, 50, 53, 56];

const AGE_DIVISIONS = [
  { name: "Festival", from_age: 0, weight_limits: { male: [], female: [] } },
  { name: "Infantil", from_age: 10, weight_limits: { male: INFANTIL_LIMITS, female: INFANTIL_LIMITS } },
  { name: "Cadete", from_age: 12, weight_limits: { male: [33, 37, 41, 45, 49, 53, 57, 61, 65], female: [29, 33, 37, 41, 44, 47, 51, 55, 59] } },
  { name: "Junior", from_age: 15, weight_limits: { male: [48, 55, 63, 73], female: [44, 49, 55, 63] } },
  { name: "Mayores", from_age: 18, weight_limits: { male: [58, 68, 80], female: [49, 57, 67] } },
  { name: "Senior", from_age: 30, weight_limits: { male: [58, 68, 80], female: [49, 57, 67] } },
];

export function saveInitialStructure(sql: SqlStorage, tournamentId: number) {
  for (const [position, { name, from_grade }] of GRADE_GROUPS.entries())
    sql.exec("INSERT INTO grade_groups (tournament_id, position, name, from_grade) VALUES (?, ?, ?, ?)", tournamentId, position, name, from_grade);
  const divisions = AGE_DIVISIONS.map(({ name, from_age, weight_limits }, position) => ({
    ...sql.exec<{ id: number }>("INSERT INTO age_divisions (tournament_id, position, name, from_age) VALUES (?, ?, ?, ?) RETURNING id", tournamentId, position, name, from_age).one(),
    weight_limits,
  }));
  saveWeightLimits(sql, divisions);
}
