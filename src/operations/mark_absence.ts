import { requireRole } from "../access";
import type { Operation } from "../api";
import { findPoomsaeRegistration, findScore, saveAbsence } from "../poomsae";
import { Problem } from "../problems";
import { storedOption } from "../stored_values";
import { integer, oneOf, readBody, validate } from "../validation";

const FIELDS = { reason: oneOf(["no_show", "withdrawn"]) };

export const mark_absence: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "CONTROL_TABLE");
  const { registration_id, reason } = validate(http, { registration_id: integer() }, { sent, fields: FIELDS });

  liveBoards.saveWhatIsNotShown(() => {
    findPoomsaeRegistration(sql, registration_id, "El ausente de poomsae solo se marca con el torneo en curso");
    if (findScore(sql, registration_id)) throw new Problem(409, "El competidor ya tiene puntaje: el admin lo corrige a nulo primero");
    saveAbsence(sql, registration_id, storedOption(reason));
  });
  return http.json({ registration_id, reason });
};
