import { requireAccount } from "../accounts";
import type { Operation } from "../api";
import { ATHLETE_COLUMNS, byNameAndId, showAthletes, type StoredAthlete } from "../athletes";

export const list_my_athletes: Operation = async (call) => {
  const { id } = await requireAccount(call);
  const { http, storage } = call;
  const { sql } = storage;
  const athletes = sql.exec<StoredAthlete>(`SELECT ${ATHLETE_COLUMNS.join(", ")} FROM athletes WHERE account_id = ?`, id).toArray().sort(byNameAndId);
  return http.json(showAthletes(sql, athletes));
};
