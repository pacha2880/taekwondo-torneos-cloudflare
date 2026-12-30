import { requireRole } from "../access";
import type { Operation } from "../api";
import { adjustCategories, GRADES, readStructure, saveWeightLimits, SHOWN_GRADES, showStructure } from "../category_structure";
import { withoutOuterSpaces } from "../outer_spaces";
import { Problem } from "../problems";
import { shownOption, storedOption } from "../stored_values";
import { compareByLetterCode } from "../text_order";
import { currentStatus, findTournament } from "../tournament";
import { type Accepted, decimalNumber, integer, list, object, oneOf, optional, orNull, readBody, text, validate, yesOrNo } from "../validation";
import { weight } from "../weight";

const FIRST_AGE_AFTER_FESTIVAL = 10;
const GROUPS = "grupos de grado";
const DIVISIONS = "divisiones de edad";

const idIfSaved = optional(orNull(integer()), null);
const name = text({ minimum: 0, maximum: 60 });
const minimumScore = optional(orNull(decimalNumber({ decimals: 4, minimum: 0, maximum: 10, refusal: "El puntaje tiene que ser un número finito con 4 decimales como máximo" })), null);
const weights = list(weight, { maximum: 30 });

const gradeGroup = object({
  id: idIfSaved,
  name,
  from_grade: oneOf(SHOWN_GRADES),
  poomsae_min_gold: minimumScore,
  poomsae_min_silver: minimumScore,
  poomsae_min_bronze: minimumScore,
});

const ageDivision = object({ id: idIfSaved, name, from_age: integer(undefined, 120), weight_limits: object({ male: weights, female: weights }) });

type SentGroup = Accepted<typeof gradeGroup>;
type SentDivision = Accepted<typeof ageDivision>;
type SentStructure = { grade_groups: SentGroup[]; age_divisions: SentDivision[] };
type SavedStructure = ReturnType<typeof readStructure>;

class OnlyValidated<Result> {
  constructor(readonly result: Result) {}
}

const reject = (text: string) => {
  throw new Problem(422, text);
};

const repeatedIn = <Item>(items: Item[]) => [...new Set(items.filter((item, position) => items.indexOf(item) !== position))];

const sentIds = (items: { id: number | null }[]) => items.flatMap(({ id }) => (id === null ? [] : [id]));

const eachWithPrevious = <Item>(items: Item[]) => items.slice(1).map((item, position) => ({ item, previous: items[position]! }));

function requireDistinctNames(kind: string, items: { name: string }[]) {
  const names = items.map(({ name }) => withoutOuterSpaces(name));
  if (names.includes("")) reject(`Hay ${kind} sin nombre`);
  const repeated = repeatedIn(names).sort(compareByLetterCode);
  if (repeated.length) reject(`Hay ${kind} con el mismo nombre: ${repeated.join(", ")}`);
}

function requireSavedIds(kind: string, items: { id: number | null }[], savedIds: number[]) {
  const ids = sentIds(items);
  if (repeatedIn(ids).length) reject(`Hay ${kind} repetidos`);
  const unknown = ids.filter((id) => !savedIds.includes(id)).sort((one, other) => one - other);
  if (unknown.length) reject(`Estos ids de ${kind} no son de este torneo: ${unknown.join(", ")}`);
}

const gradeOrder = ({ from_grade }: SentGroup) => GRADES.indexOf(storedOption(from_grade));

function requireValidGroups(groups: SentGroup[], saved: SavedStructure["grade_groups"]) {
  if (!groups.length) reject("Tiene que haber al menos un grupo de grado");
  requireDistinctNames(GROUPS, groups);
  requireSavedIds(GROUPS, groups, saved.map(({ id }) => id));
  if (gradeOrder(groups[0]!) !== 0) reject("El primer grupo de grado tiene que empezar en 10mo Kup");
  for (const { item, previous } of eachWithPrevious(groups))
    if (gradeOrder(item) <= gradeOrder(previous)) reject(`El grupo «${item.name}» tiene que empezar en un grado mayor que «${previous.name}»`);
  for (const { name, poomsae_min_gold, poomsae_min_silver, poomsae_min_bronze } of groups) {
    const minimums = [poomsae_min_gold, poomsae_min_silver, poomsae_min_bronze].filter((minimum) => minimum !== null);
    if (eachWithPrevious(minimums).some(({ item, previous }) => item > previous)) reject(`Los mínimos de poomsae de «${name}» no pueden ir de menor a mayor: oro, plata y bronce`);
  }
  const lastSaved = saved.at(-1)!;
  if (groups.at(-1)!.id !== lastSaved.id) reject(`El último grupo («${lastSaved.name}») no se puede quitar: tiene que seguir último, con su id`);
}

function requireValidDivisions(divisions: SentDivision[], saved: SavedStructure["age_divisions"]) {
  if (!divisions.length) reject("Tiene que haber al menos una división de edad después de Festival");
  requireDistinctNames(DIVISIONS, divisions);
  if (divisions.some(({ name }) => withoutOuterSpaces(name).toLowerCase() === "festival")) reject("Festival es fijo: no se envía en la estructura");
  requireSavedIds(DIVISIONS, divisions, saved.filter(({ has_weight_divisions }) => has_weight_divisions).map(({ id }) => id));
  if (divisions[0]!.from_age !== FIRST_AGE_AFTER_FESTIVAL) reject("La primera división de edad tiene que empezar en 10 (Festival llega hasta 9)");
  for (const { item, previous } of eachWithPrevious(divisions))
    if (item.from_age <= previous.from_age) reject(`La división «${item.name}» tiene que empezar en una edad mayor que «${previous.name}»`);
  for (const { name, weight_limits } of divisions)
    for (const [limits, shownGender] of [[weight_limits.male, "masculinos"], [weight_limits.female, "femeninos"]] as const)
      if (eachWithPrevious([0, ...limits]).some(({ item, previous }) => item <= previous)) reject(`Los pesos ${shownGender} de «${name}» tienen que ser positivos, de menor a mayor y sin repetir`);
}

function deleteWhatDidNotCome(sql: SqlStorage, tournamentId: number, { grade_groups, age_divisions }: SentStructure, saved: SavedStructure) {
  const missingFrom = (sent: { id: number | null }[], savedItems: { id: number }[]) => JSON.stringify(savedItems.map(({ id }) => id).filter((id) => !sentIds(sent).includes(id)));
  const missingGroups = missingFrom(grade_groups, saved.grade_groups);
  const missingDivisions = missingFrom(age_divisions, saved.age_divisions.filter(({ has_weight_divisions }) => has_weight_divisions));
  sql.exec("DELETE FROM weight_limits WHERE age_division_id IN (SELECT value FROM json_each(?))", JSON.stringify(saved.age_divisions.map(({ id }) => id)));
  sql.exec(
    "DELETE FROM categories WHERE tournament_id = ? AND (grade_group_id IN (SELECT value FROM json_each(?)) OR age_division_id IN (SELECT value FROM json_each(?)))",
    tournamentId,
    missingGroups,
    missingDivisions,
  );
  sql.exec("DELETE FROM grade_groups WHERE id IN (SELECT value FROM json_each(?))", missingGroups);
  sql.exec("DELETE FROM age_divisions WHERE id IN (SELECT value FROM json_each(?))", missingDivisions);
}

function saveRow(sql: SqlStorage, table: "grade_groups" | "age_divisions", id: number | null, row: Record<string, string | number | null>) {
  const columns = Object.keys(row);
  const saved =
    id === null
      ? sql.exec<{ id: number }>(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")}) RETURNING id`, ...Object.values(row))
      : sql.exec<{ id: number }>(`UPDATE ${table} SET ${columns.map((column) => `${column} = ?`).join(", ")} WHERE id = ? RETURNING id`, ...Object.values(row), id);
  return saved.one().id;
}

function saveStructure(sql: SqlStorage, tournament_id: number, { grade_groups, age_divisions }: SentStructure) {
  for (const [position, { id, name, from_grade, ...minimums }] of grade_groups.entries())
    saveRow(sql, "grade_groups", id, { tournament_id, position, name: withoutOuterSpaces(name), from_grade: storedOption(from_grade), ...minimums });
  const divisions = age_divisions.map(({ id, name, from_age, weight_limits }, position) => ({
    id: saveRow(sql, "age_divisions", id, { tournament_id, position: position + 1, name: withoutOuterSpaces(name), from_age }),
    weight_limits,
  }));
  saveWeightLimits(sql, divisions);
  adjustCategories(sql, tournament_id);
}

const previewCategories = (sql: SqlStorage, tournamentId: number) =>
  sql
    .exec<{ discipline: string; grade_group_name: string | null; gender: string; age_label: string; weight_label: string }>(
      `SELECT discipline, grade_groups.name AS grade_group_name, gender, age_label, weight_label
      FROM categories LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE categories.tournament_id = ? ORDER BY categories.id`,
      tournamentId,
    )
    .toArray()
    .map((category) => ({ ...category, discipline: shownOption(category.discipline), gender: shownOption(category.gender) }));

function replaceStructure(sql: SqlStorage, tournamentId: number, sent: SentStructure) {
  if (currentStatus(findTournament(sql, tournamentId)) !== "DRAFT") throw new Problem(409, "La estructura de categorías solo se cambia con el torneo en preparación");
  const saved = readStructure(sql, tournamentId);
  requireValidGroups(sent.grade_groups, saved.grade_groups);
  requireValidDivisions(sent.age_divisions, saved.age_divisions);
  deleteWhatDidNotCome(sql, tournamentId, sent, saved);
  saveStructure(sql, tournamentId, sent);
  return { ...showStructure(readStructure(sql, tournamentId)), categories: previewCategories(sql, tournamentId) };
}

function undoingAfterwards<Result>(storage: DurableObjectStorage, work: () => Result) {
  try {
    return storage.transactionSync((): Result => {
      throw new OnlyValidated(work());
    });
  } catch (signal) {
    if (signal instanceof OnlyValidated) return signal.result as Result;
    throw signal;
  }
}

export const update_category_structure: Operation = async (call) => {
  const { http, storage } = call;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { tournament_id, validate_only, ...structure } = validate(
    http,
    { tournament_id: integer() },
    { sent, fields: { grade_groups: list(gradeGroup), age_divisions: list(ageDivision) } },
    { validate_only: optional(yesOrNo, false) },
  );
  const replace = () => replaceStructure(storage.sql, tournament_id, structure);
  return http.json(validate_only ? undoingAfterwards(storage, replace) : storage.transactionSync(replace));
};
