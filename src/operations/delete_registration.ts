import { requireRole } from "../access";
import type { Operation } from "../api";
import { findRegistration, requireOpenRegistrations } from "../registrations";
import { integer, validate } from "../validation";

export const delete_registration: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { registration_id } = validate(http, { registration_id: integer() });

  storage.transactionSync(() => {
    requireOpenRegistrations(findRegistration(sql, registration_id));
    sql.exec("DELETE FROM registrations WHERE id = ?", registration_id);
  });
  return http.body(null, 204);
};
