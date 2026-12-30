import { requireRole } from "../access";
import type { Operation } from "../api";
import { showRegistration } from "../registrations";
import { integer, validate } from "../validation";
import { findRegistrationAtWeighIn, STATUSES_THAT_WEIGH } from "../weigh_in";

export const clear_weigh_in: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "WEIGH_IN");
  const { registration_id } = validate(http, { registration_id: integer() });

  const cleared = storage.transactionSync(() => {
    findRegistrationAtWeighIn(sql, registration_id, STATUSES_THAT_WEIGH);
    sql.exec("UPDATE registrations SET weigh_in_status = 'PENDING', first_weight_kg = NULL, second_weight_kg = NULL WHERE id = ?", registration_id);
    return showRegistration(sql, registration_id);
  });
  return http.json(cleared);
};
