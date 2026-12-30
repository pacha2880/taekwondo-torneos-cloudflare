import { requireRole } from "../access";
import { requireExistingAccount, saveAccountOfAthlete } from "../accounts";
import type { Operation } from "../api";
import { findAthlete } from "../athletes";
import { integer, readBody, validate } from "../validation";

export const link_athlete_to_account: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { athlete_id, account_id } = validate(http, { athlete_id: integer() }, { sent, fields: { account_id: integer(1) } });

  const linked = liveBoards.saveWhatIsNotShown(() => {
    findAthlete(sql, athlete_id);
    requireExistingAccount(sql, account_id);
    return saveAccountOfAthlete(sql, athlete_id, account_id);
  });
  return http.json(linked);
};
