import { requireRole } from "../access";
import type { Operation } from "../api";
import { findPoomsaeRegistration, findScore, poomsaeScore, requireScoreOfNobodyElse, showScore } from "../poomsae";
import { Problem } from "../problems";
import { havePassedMinutesSince, storedNow } from "../stored_values";
import { integer, orNull, readBody, validate } from "../validation";

const saveCorrection = (sql: SqlStorage, registrationId: number, correctedBy: string, previousScore: number) =>
  sql.exec("INSERT INTO poomsae_score_corrections (registration_id, corrected_by, corrected_at, previous_score) VALUES (?, ?, ?, ?)", registrationId, correctedBy, storedNow(), previousScore);

export const create_poomsae_score_correction: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const { username } = await requireRole(call, "ADMIN");
  const { registration_id, score } = validate(http, { registration_id: integer() }, { sent, fields: { score: orNull(poomsaeScore) } });

  const corrected = liveBoards.saveWhatIsNotShown(() => {
    const registration = findPoomsaeRegistration(sql, registration_id, "Solo se puede corregir un puntaje con el torneo en curso");
    const saved = findScore(sql, registration_id);
    if (!saved) throw new Problem(409, "El competidor no tiene puntaje que corregir");
    if (havePassedMinutesSince(saved.recorded_at, registration.correction_window_minutes)) throw new Problem(409, "Pasó el plazo para corregir este puntaje");
    if (score !== null) requireScoreOfNobodyElse(sql, registration, score);
    saveCorrection(sql, registration_id, username, saved.score);
    if (score === null) {
      sql.exec("DELETE FROM poomsae_scores WHERE registration_id = ?", registration_id);
      return null;
    }
    sql.exec("UPDATE poomsae_scores SET score = ? WHERE registration_id = ?", score, registration_id);
    return showScore(sql, { ...saved, score });
  });
  return corrected ? http.json(corrected) : http.body(null, 204);
};
