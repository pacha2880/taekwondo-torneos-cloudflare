import { requireRole } from "../access";
import type { Operation } from "../api";
import { findRegistrationToAward, saveDelivery, showAward } from "../awards";
import { integer, validate } from "../validation";

export const unmark_award_delivered: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  await requireRole(call, "AWARDS");
  const { registration_id } = validate(http, { registration_id: integer() });

  const undelivered = liveBoards.saveWhatIsNotShown(() => {
    const registration = findRegistrationToAward(sql, registration_id);
    saveDelivery(sql, registration_id, null, null);
    return showAward(sql, registration);
  });
  return http.json(undelivered);
};
