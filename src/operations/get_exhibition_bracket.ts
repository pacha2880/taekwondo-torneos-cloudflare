import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { showBracket } from "../bracket_view";
import { findExhibition } from "../exhibitions";
import { integer, validate } from "../validation";

export const get_exhibition_bracket: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { bracket_id } = validate(http, { bracket_id: integer() });
  return http.json(showBracket(storage.sql, findExhibition(storage.sql, bracket_id, requester)));
};
