import { requireAccount } from "../accounts";
import type { Operation } from "../api";
import { findAthlete } from "../athletes";
import { deleteRegistration, findRegistration, registrationNotFound, requireOpenRegistrations, STATUSES_THAT_ADMIT_CHANGES_OF_A_FAMILY } from "../registrations";
import { integer, validate } from "../validation";

export const delete_my_registration: Operation = async (call) => {
  const { id } = await requireAccount(call);
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const { registration_id } = validate(http, { registration_id: integer() });

  liveBoards.saveWhatIsNotShown(() => {
    const registration = findRegistration(sql, registration_id);
    if (findAthlete(sql, registration.athlete_id).account_id !== id) throw registrationNotFound();
    requireOpenRegistrations(registration, STATUSES_THAT_ADMIT_CHANGES_OF_A_FAMILY);
    deleteRegistration(sql, registration_id);
  });
  return http.body(null, 204);
};
