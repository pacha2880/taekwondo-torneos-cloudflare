import { requireRole } from "../access";
import type { Operation } from "../api";
import { findAthlete } from "../athletes";
import { enrollAthlete, ENROLLMENT_FIELDS } from "../enrollment";
import { STATUSES_THAT_ADMIT_CHANGES } from "../registrations";
import { readBody, validate } from "../validation";

export const create_registration: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const requester = await requireRole(call, "ADMIN");
  const { athlete_id, category_id } = validate(http, {}, { sent, fields: ENROLLMENT_FIELDS });

  const created = storage.transactionSync(() =>
    enrollAthlete(sql, findAthlete(sql, athlete_id), category_id, { requester, statusesThatAdmitChanges: STATUSES_THAT_ADMIT_CHANGES, accountId: null }),
  );
  return http.json(created, 201);
};
