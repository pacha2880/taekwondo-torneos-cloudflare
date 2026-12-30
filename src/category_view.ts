import { categoryName } from "./category_name";
import { IS_FESTIVAL_IN_SQL } from "./festival";
import { shownOption } from "./stored_values";

export type StoredCategory = {
  discipline: string;
  gender: string;
  age_label: string;
  weight_label: string;
  grade_group_name: string | null;
  has_bracket: number;
  is_festival: number;
};

export const CATEGORY_COLUMNS = `categories.id, categories.tournament_id, discipline, gender, age_label, min_age, max_age, weight_label, min_weight, max_weight, rounds_to_win, area_id, grade_group_id,
  EXISTS (SELECT 1 FROM brackets WHERE category_id = categories.id) AS has_bracket`;

export const showCategory = (category: StoredCategory) => ({
  ...category,
  discipline: shownOption(category.discipline),
  gender: shownOption(category.gender),
  name: categoryName(category),
  has_bracket: category.has_bracket === 1,
  is_festival: category.is_festival === 1,
});

export const showCategoriesWithIds = (sql: SqlStorage, categoryIds: number[]) =>
  sql
    .exec<StoredCategory>(
      `SELECT ${CATEGORY_COLUMNS}, grade_groups.name AS grade_group_name, ${IS_FESTIVAL_IN_SQL} AS is_festival
      FROM categories
      JOIN age_divisions ON age_divisions.id = age_division_id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE categories.id IN (SELECT value FROM json_each(?))
      ORDER BY categories.id`,
      JSON.stringify(categoryIds),
    )
    .toArray()
    .map(showCategory);
