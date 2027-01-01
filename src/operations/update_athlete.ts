import { requireRole } from "../access";
import type { Operation } from "../api";
import { ATHLETE_CHANGES, ATHLETE_PATH, CONFIRMATION, updateAthlete } from "../athlete_update";
import { findAthlete } from "../athletes";
import { STATUSES_WHERE_AN_ADMIN_CHANGES_THE_CLUB } from "../competing_club";
import { STATUSES_THAT_ADMIT_CHANGES } from "../registrations";
import { readBody, validate } from "../validation";

export const update_athlete: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { athlete_id, confirm_withdrawal, ...changes } = validate(http, ATHLETE_PATH, { sent, fields: ATHLETE_CHANGES }, CONFIRMATION);

  const updated = storage.transactionSync(() =>
    updateAthlete(sql, findAthlete(sql, athlete_id), changes, {
      isConfirmed: confirm_withdrawal,
      statusesThatAdmitChanges: STATUSES_THAT_ADMIT_CHANGES,
      statusesThatChangeTheClub: STATUSES_WHERE_AN_ADMIN_CHANGES_THE_CLUB,
    }),
  );
  return http.json(updated);
};
