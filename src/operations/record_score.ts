import { requireRole } from "../access";
import type { Operation } from "../api";
import { findPoomsaeRegistration, findScore, poomsaeScore, requireScoreOfNobodyElse, showScore } from "../poomsae";
import { Problem } from "../problems";
import { storedNow } from "../stored_values";
import { integer, readBody, validate } from "../validation";

export const record_score: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const { username } = await requireRole(call, "CONTROL_TABLE");
  const { registration_id, score } = validate(http, { registration_id: integer() }, { sent, fields: { score: poomsaeScore } });

  const recorded = liveBoards.saveWhatIsNotShown(() => {
    const registration = findPoomsaeRegistration(sql, registration_id, "El puntaje de poomsae solo se carga con el torneo en curso");
    const saved = findScore(sql, registration_id);
    if (saved?.score === score) return showScore(sql, saved);
    if (saved) throw new Problem(409, "El competidor ya tiene puntaje: lo corrige el admin");
    if (registration.poomsae_absence !== null) throw new Problem(409, "El competidor está marcado ausente: quitá la marca para cargarle puntaje");
    requireScoreOfNobodyElse(sql, registration, score);

    const created = { registration_id, score, recorded_by: username, recorded_at: storedNow() };
    sql.exec("INSERT INTO poomsae_scores (registration_id, score, recorded_by, recorded_at) VALUES (?, ?, ?, ?)", registration_id, score, created.recorded_by, created.recorded_at);
    return showScore(sql, created);
  });
  return http.json(recorded);
};
