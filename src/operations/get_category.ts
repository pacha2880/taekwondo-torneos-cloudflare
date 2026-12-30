import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { requireVisibleCategory } from "../category_access";
import { CATEGORY_COLUMNS, showCategory, type StoredCategory } from "../category_view";
import { IS_FESTIVAL_IN_SQL } from "../festival";
import { integer, validate } from "../validation";

export const get_category: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { category_id } = validate(http, { category_id: integer() });
  requireVisibleCategory(sql, category_id, requester);

  const category = sql
    .exec<StoredCategory>(
      `SELECT ${CATEGORY_COLUMNS}, grade_groups.name AS grade_group_name, ${IS_FESTIVAL_IN_SQL} AS is_festival
      FROM categories
      JOIN age_divisions ON age_divisions.id = age_division_id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE categories.id = ?`,
      category_id,
    )
    .one();
  return http.json(showCategory(category));
};
