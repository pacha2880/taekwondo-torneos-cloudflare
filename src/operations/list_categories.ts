import { canSeeTournament, identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { GENDERS } from "../category_structure";
import { CATEGORY_WITH_BRACKET, DISCIPLINES, type ListedCategory, showCategories } from "../category_view";
import { requireVisibleRegistrants } from "../registrants_access";
import { whereAll } from "../sql_filters";
import { storedOption } from "../stored_values";
import type { StoredTournament } from "../tournament";
import { integer, oneOf, optional, validate, yesOrNo } from "../validation";

type ListedTournament = Pick<StoredTournament, "status" | "registration_deadline"> & { id: number };

const FILTERS = {
  tournament_id: optional(integer(), undefined),
  grade_group_id: optional(integer(), undefined),
  gender: optional(oneOf(GENDERS), undefined),
  discipline: optional(oneOf(DISCIPLINES), undefined),
  has_registrants: optional(yesOrNo, undefined),
};

function findTournaments(sql: SqlStorage, tournamentId: number | undefined) {
  const columns = "SELECT id, status, registration_deadline FROM tournaments";
  const found = tournamentId === undefined ? sql.exec<ListedTournament>(columns) : sql.exec<ListedTournament>(`${columns} WHERE id = ?`, tournamentId);
  return found.toArray();
}

export const list_categories: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { tournament_id, grade_group_id, gender, discipline, has_registrants } = validate(http, {}, undefined, FILTERS);

  const tournaments = findTournaments(sql, tournament_id);
  if (has_registrants !== undefined) requireVisibleRegistrants(tournament_id === undefined ? undefined : tournaments[0], requester);
  const visibleIds = tournaments.filter(({ status }) => canSeeTournament(status, requester)).map(({ id }) => id);

  const { where, values } = whereAll([
    { condition: "tournament_id IN (SELECT value FROM json_each(?))", value: JSON.stringify(visibleIds) },
    { condition: "grade_group_id = ?", value: grade_group_id },
    { condition: "gender = ?", value: gender && storedOption(gender) },
    { condition: "discipline = ?", value: discipline && storedOption(discipline) },
    { condition: "EXISTS (SELECT 1 FROM registrations WHERE category_id = categories.id) = ?", value: has_registrants === undefined ? undefined : Number(has_registrants) },
  ]);
  const categories = sql
    .exec<ListedCategory>(`SELECT ${CATEGORY_WITH_BRACKET}, age_division_id FROM categories ${where}`, ...values)
    .toArray()
    .sort((one, other) => one.id - other.id);
  return http.json(showCategories(sql, categories));
};
