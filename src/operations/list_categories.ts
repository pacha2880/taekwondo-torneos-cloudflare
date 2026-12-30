import { canSeeTournament, identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { GENDERS } from "../category_structure";
import { CATEGORY_COLUMNS, showCategory, type StoredCategory } from "../category_view";
import { IS_FESTIVAL_IN_SQL } from "../festival";
import { requireVisibleRegistrants } from "../registrants_access";
import { storedOption } from "../stored_values";
import type { StoredTournament } from "../tournament";
import { integer, oneOf, optional, validate, yesOrNo } from "../validation";

type ListedCategory = Omit<StoredCategory, "grade_group_name" | "is_festival"> & { id: number; grade_group_id: number | null; age_division_id: number };

type ListedTournament = Pick<StoredTournament, "status" | "registration_deadline"> & { id: number };

const IN_THE_LIST = "IN (SELECT value FROM json_each(?))";

const FILTERS = {
  tournament_id: optional(integer(), undefined),
  grade_group_id: optional(integer(), undefined),
  gender: optional(oneOf(GENDERS), undefined),
  discipline: optional(oneOf(["sparring", "poomsae"]), undefined),
  has_registrants: optional(yesOrNo, undefined),
};

function findTournaments(sql: SqlStorage, tournamentId: number | undefined) {
  const columns = "SELECT id, status, registration_deadline FROM tournaments";
  const found = tournamentId === undefined ? sql.exec<ListedTournament>(columns) : sql.exec<ListedTournament>(`${columns} WHERE id = ?`, tournamentId);
  return found.toArray();
}

function showCategories(sql: SqlStorage, categories: ListedCategory[]) {
  const gradeGroupIds = JSON.stringify([...new Set(categories.map(({ grade_group_id }) => grade_group_id))]);
  const ageDivisionIds = JSON.stringify([...new Set(categories.map(({ age_division_id }) => age_division_id))]);
  const gradeGroups = sql.exec<{ id: number; name: string }>(`SELECT id, name FROM grade_groups WHERE id ${IN_THE_LIST}`, gradeGroupIds).toArray();
  const ageDivisions = sql.exec<{ id: number; is_festival: number }>(`SELECT id, ${IS_FESTIVAL_IN_SQL} AS is_festival FROM age_divisions WHERE id ${IN_THE_LIST}`, ageDivisionIds).toArray();
  const gradeGroupNames = new Map<number | null, string>(gradeGroups.map(({ id, name }) => [id, name]));
  const festivals = new Map(ageDivisions.map(({ id, is_festival }) => [id, is_festival]));
  return categories.map(({ age_division_id, ...category }) =>
    showCategory({ ...category, grade_group_name: gradeGroupNames.get(category.grade_group_id) ?? null, is_festival: festivals.get(age_division_id)! }),
  );
}

export const list_categories: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { tournament_id, grade_group_id, gender, discipline, has_registrants } = validate(http, {}, undefined, FILTERS);

  const tournaments = findTournaments(sql, tournament_id);
  if (has_registrants !== undefined) requireVisibleRegistrants(tournament_id === undefined ? undefined : tournaments[0], requester);
  const visibleIds = tournaments.filter(({ status }) => canSeeTournament(status, requester)).map(({ id }) => id);

  const conditions = [
    { condition: `tournament_id ${IN_THE_LIST}`, value: JSON.stringify(visibleIds) },
    { condition: "grade_group_id = ?", value: grade_group_id },
    { condition: "gender = ?", value: gender && storedOption(gender) },
    { condition: "discipline = ?", value: discipline && storedOption(discipline) },
    { condition: "EXISTS (SELECT 1 FROM registrations WHERE category_id = categories.id) = ?", value: has_registrants === undefined ? undefined : Number(has_registrants) },
  ].flatMap(({ condition, value }) => (value === undefined ? [] : [{ condition, value }]));
  const categories = sql
    .exec<ListedCategory>(
      `SELECT ${CATEGORY_COLUMNS}, age_division_id FROM categories WHERE ${conditions.map(({ condition }) => condition).join(" AND ")}`,
      ...conditions.map(({ value }) => value),
    )
    .toArray()
    .sort((one, other) => one.id - other.id);
  return http.json(showCategories(sql, categories));
};
