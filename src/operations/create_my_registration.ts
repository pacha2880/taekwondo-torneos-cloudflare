import { findAthleteOfAccount, requireAccount } from "../accounts";
import type { Operation } from "../api";
import { enrollAthlete, ENROLLMENT_FIELDS } from "../enrollment";
import { STATUSES_THAT_ADMIT_CHANGES_OF_A_FAMILY } from "../registrations";
import { readBody, validate } from "../validation";

export const create_my_registration: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const { id } = await requireAccount(call);
  const { athlete_id, category_id } = validate(http, {}, { sent, fields: ENROLLMENT_FIELDS });

  const created = liveBoards.saveWhatIsNotShown(() =>
    enrollAthlete(sql, findAthleteOfAccount(sql, athlete_id, id), category_id, { requester: null, statusesThatAdmitChanges: STATUSES_THAT_ADMIT_CHANGES_OF_A_FAMILY, accountId: id }),
  );
  return http.json(created, 201);
};
