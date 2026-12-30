import { requireRole } from "../access";
import type { Operation } from "../api";
import { ATHLETE_COLUMNS, byNameAndId, showAthletes, type StoredAthlete } from "../athletes";
import { SEARCH_FILTERS, textFinder } from "../text_search";
import { validate } from "../validation";

export const list_athletes: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const isFoundIn = textFinder(validate(http, {}, undefined, SEARCH_FILTERS).q);

  const athletes = sql
    .exec<StoredAthlete>(`SELECT ${ATHLETE_COLUMNS.join(", ")} FROM athletes`)
    .toArray()
    .filter(({ name, ci }) => isFoundIn([name, ci]))
    .sort(byNameAndId);
  return http.json(showAthletes(sql, athletes));
};
