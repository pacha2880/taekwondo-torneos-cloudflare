import { requireRole } from "../access";
import { saveAccountOfAthlete } from "../accounts";
import type { Operation } from "../api";
import { findAthlete } from "../athletes";
import { integer, validate } from "../validation";

export const unlink_athlete_from_account: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { athlete_id } = validate(http, { athlete_id: integer() });

  const unlinked = liveBoards.saveWhatIsNotShown(() => {
    findAthlete(sql, athlete_id);
    return saveAccountOfAthlete(sql, athlete_id, null);
  });
  return http.json(unlinked);
};
