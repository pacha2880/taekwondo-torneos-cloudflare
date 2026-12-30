import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { BRACKET_COLUMNS, showBracket, type StoredBracket } from "../bracket_view";
import { requireVisibleCategory } from "../category_access";
import { Problem } from "../problems";
import { integer, validate } from "../validation";

export const get_bracket: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { category_id } = validate(http, { category_id: integer() });
  requireVisibleCategory(sql, category_id, requester);

  const bracket = sql
    .exec<StoredBracket>(`SELECT ${BRACKET_COLUMNS} FROM brackets WHERE category_id = ?`, category_id)
    .toArray()[0];
  if (!bracket) throw new Problem(404, "Esta categoría todavía no tiene una llave");

  return http.json(showBracket(sql, bracket));
};
