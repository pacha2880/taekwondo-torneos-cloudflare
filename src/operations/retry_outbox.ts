import { requireRole } from "../access";
import type { Operation } from "../api";
import { saveAndScheduleRound, scheduleNow } from "../closing_rounds";
import { findEmailService } from "../email_service";
import { showOutbox } from "../outbox";
import { Problem } from "../problems";
import { findTournament } from "../tournament";
import { integer, validate } from "../validation";

export const retry_outbox: Operation = async (call) => {
  const { http, storage, env, liveBoards } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { tournament_id } = validate(http, { tournament_id: integer() });

  const retry = () => {
    findTournament(sql, tournament_id);
    if (!findEmailService(env)) throw new Problem(409, "No hay clave de Brevo configurada");
    sql.exec("UPDATE outbox_emails SET status = 'PENDING', attempts = 0, last_error = NULL WHERE tournament_id = ? AND status IN ('HELD', 'FAILED')", tournament_id);
    return showOutbox(sql, tournament_id);
  };
  const retried = await saveAndScheduleRound(storage, env, () => liveBoards.saveWhatIsNotShown(retry), scheduleNow);
  return http.json(retried);
};
