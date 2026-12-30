import { requireRole } from "../access";
import type { Operation } from "../api";
import { ATHLETE_COLUMNS, showAthletes, type StoredAthlete } from "../athletes";
import { requireVisibleCategory } from "../category_access";
import { isEligible, readRequirements } from "../eligibility";
import { integer, validate } from "../validation";

export const list_eligible_athletes: Operation = async (call) => {
  const requester = await requireRole(call, "ADMIN");
  const { http, storage } = call;
  const { sql } = storage;
  const { category_id } = validate(http, { category_id: integer() });
  requireVisibleCategory(sql, category_id, requester);

  const requirements = readRequirements(sql, category_id);
  const athletes = sql
    .exec<StoredAthlete>(`SELECT ${ATHLETE_COLUMNS.join(", ")} FROM athletes ORDER BY name, id`)
    .toArray()
    .filter((athlete) => isEligible(athlete, requirements));
  return http.json(showAthletes(sql, athletes));
};
