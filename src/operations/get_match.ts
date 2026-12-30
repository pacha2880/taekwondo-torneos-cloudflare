import type { Operation } from "../api";
import { matchNotFound } from "../match_progress";
import { showMatches } from "../match_view";
import { integer, validate } from "../validation";

export const get_match: Operation = ({ http, storage }) => {
  const { match_id } = validate(http, { match_id: integer() });
  const match = showMatches(storage.sql, "id", match_id)[0];
  if (!match) throw matchNotFound();
  return http.json(match);
};
