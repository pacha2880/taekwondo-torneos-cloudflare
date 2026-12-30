import { requireRole } from "../access";
import type { Operation } from "../api";
import { isWeightWithin } from "../eligibility";
import { showRegistration } from "../registrations";
import { integer, readBody, validate } from "../validation";
import { findRegistrationAtWeighIn } from "../weigh_in";
import { weightOnTheScale } from "../weight";

export const record_weigh_in: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "WEIGH_IN");
  const { registration_id, weight_kg } = validate(http, { registration_id: integer() }, { sent, fields: { weight_kg: weightOnTheScale } });

  const weighed = storage.transactionSync(() => {
    const registration = findRegistrationAtWeighIn(sql, registration_id, ["PENDING", "SECOND_ALLOWED"]);
    const { column, statusIfOutside } =
      registration.weigh_in_status === "PENDING"
        ? { column: "first_weight_kg", statusIfOutside: "FAILED_FIRST" }
        : { column: "second_weight_kg", statusIfOutside: "DISQUALIFIED" };
    const status = isWeightWithin(weight_kg, registration) ? "CLEARED" : statusIfOutside;
    sql.exec(`UPDATE registrations SET ${column} = ?, weigh_in_status = ? WHERE id = ?`, weight_kg, status, registration_id);
    return showRegistration(sql, registration_id);
  });
  return http.json(weighed);
};
