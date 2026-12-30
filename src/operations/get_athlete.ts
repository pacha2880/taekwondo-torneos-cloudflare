import { requireRole } from "../access";
import type { Operation } from "../api";
import { findAthlete, showAthletes } from "../athletes";
import { integer, validate } from "../validation";

export const get_athlete: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { athlete_id } = validate(http, { athlete_id: integer() });
  return http.json(showAthletes(sql, [findAthlete(sql, athlete_id)])[0]);
};
