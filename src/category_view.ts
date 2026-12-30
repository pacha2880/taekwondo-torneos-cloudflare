import { categoryName } from "./category_name";
import { IS_FESTIVAL_IN_SQL } from "./festival";
import { shownOption } from "./stored_values";

export const DISCIPLINES = ["sparring", "poomsae"] as const;

type StoredCategory = {
  tournament_id: number;
  discipline: string;
  gender: string;
  age_label: string;
  weight_label: string;
  grade_group_name: string | null;
  has_bracket: number;
  is_festival: number;
};

export type ListedCategory = Omit<StoredCategory, "grade_group_name" | "is_festival"> & { id: number; grade_group_id: number | null; age_division_id: number };

export const CATEGORY_COLUMNS = ["id", "tournament_id", "discipline", "gender", "age_label", "min_age", "max_age", "weight_label", "min_weight", "max_weight", "rounds_to_win", "area_id", "grade_group_id"];

export const CATEGORY_WITH_BRACKET = `${CATEGORY_COLUMNS.map((column) => `categories.${column}`).join(", ")}, EXISTS (SELECT 1 FROM brackets WHERE category_id = categories.id) AS has_bracket`;

const IN_THE_LIST = "IN (SELECT value FROM json_each(?))";

const showCategory = (category: StoredCategory) => ({
  ...category,
  discipline: shownOption(category.discipline),
  gender: shownOption(category.gender),
  name: categoryName(category),
  has_bracket: category.has_bracket === 1,
  is_festival: category.is_festival === 1,
});

export function showCategories(sql: SqlStorage, categories: ListedCategory[]) {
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

export const showCategoriesWithIds = (sql: SqlStorage, categoryIds: number[]) =>
  sql
    .exec<StoredCategory>(
      `SELECT ${CATEGORY_WITH_BRACKET}, grade_groups.name AS grade_group_name, ${IS_FESTIVAL_IN_SQL} AS is_festival
      FROM categories
      JOIN age_divisions ON age_divisions.id = age_division_id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE categories.id ${IN_THE_LIST}
      ORDER BY categories.id`,
      JSON.stringify(categoryIds),
    )
    .toArray()
    .map(showCategory);
