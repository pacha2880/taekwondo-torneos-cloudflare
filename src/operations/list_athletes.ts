import { requireRole } from "../access";
import type { Operation } from "../api";
import { ATHLETE_COLUMNS, showAthletes, type StoredAthlete } from "../athletes";
import { compareByLetterCode } from "../text_order";
import { withoutCaseOrAccents } from "../text_search";
import { optional, text, validate } from "../validation";

const FILTERS = { q: optional(text({ minimum: 0, maximum: Infinity, trimmed: true }), "") };

export const list_athletes: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const searched = withoutCaseOrAccents(validate(http, {}, undefined, FILTERS).q);

  const athletes = sql
    .exec<StoredAthlete>(`SELECT ${ATHLETE_COLUMNS.join(", ")} FROM athletes`)
    .toArray()
    .filter(({ name, ci }) => [name, ci ?? ""].some((text) => withoutCaseOrAccents(text).includes(searched)))
    .sort((one, other) => compareByLetterCode(one.name, other.name) || one.id - other.id);
  return http.json(showAthletes(sql, athletes));
};
