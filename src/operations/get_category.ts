import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { requireVisibleCategory } from "../category_access";
import { showCategoriesWithIds } from "../category_view";
import { integer, validate } from "../validation";

export const get_category: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { category_id } = validate(http, { category_id: integer() });
  requireVisibleCategory(sql, category_id, requester);
  return http.json(showCategoriesWithIds(sql, [category_id])[0]);
};
