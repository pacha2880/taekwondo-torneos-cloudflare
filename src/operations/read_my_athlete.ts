import { findAthleteOfAccount, requireAccount } from "../accounts";
import type { Operation } from "../api";
import { showAthletes } from "../athletes";
import { integer, validate } from "../validation";

export const read_my_athlete: Operation = async (call) => {
  const { id } = await requireAccount(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { athlete_id } = validate(http, { athlete_id: integer() });
  return http.json(showAthletes(sql, [findAthleteOfAccount(sql, athlete_id, id)])[0]);
};
