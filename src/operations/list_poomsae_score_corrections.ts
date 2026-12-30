import { requireRole } from "../access";
import type { Operation } from "../api";
import { showCorrections } from "../poomsae";
import { findRegistration } from "../registrations";
import { integer, validate } from "../validation";

export const list_poomsae_score_corrections: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { registration_id } = validate(http, { registration_id: integer() });
  findRegistration(sql, registration_id);
  return http.json(showCorrections(sql, registration_id));
};
