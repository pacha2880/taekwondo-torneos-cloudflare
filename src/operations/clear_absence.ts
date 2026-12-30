import { requireRole } from "../access";
import type { Operation } from "../api";
import { findPoomsaeRegistration, saveAbsence } from "../poomsae";
import { integer, validate } from "../validation";

export const clear_absence: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  await requireRole(call, "CONTROL_TABLE");
  const { registration_id } = validate(http, { registration_id: integer() });

  liveBoards.saveWhatIsNotShown(() => {
    findPoomsaeRegistration(sql, registration_id, "El ausente de poomsae solo se quita con el torneo en curso");
    saveAbsence(sql, registration_id, null);
  });
  return http.body(null, 204);
};
