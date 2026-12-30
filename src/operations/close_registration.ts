import { requireRole } from "../access";
import type { Operation } from "../api";
import { scheduleAfterChangingTournament } from "../closing_rounds";
import { Problem } from "../problems";
import { storedNow } from "../stored_values";
import { currentStatus, findTournament, showTournament } from "../tournament";
import { integer, validate } from "../validation";

export const close_registration: Operation = async (call) => {
  const { http, storage, env } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { tournament_id } = validate(http, { tournament_id: integer() });

  const closed = storage.transactionSync(() => {
    if (currentStatus(findTournament(sql, tournament_id)) !== "REGISTRATION_OPEN") throw new Problem(409, "Las inscripciones no están abiertas");
    sql.exec("UPDATE tournaments SET registration_deadline = ? WHERE id = ?", storedNow(), tournament_id);
    return findTournament(sql, tournament_id);
  });
  await scheduleAfterChangingTournament(storage, env);
  return http.json(showTournament(closed));
};
