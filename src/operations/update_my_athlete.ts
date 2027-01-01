import { CI_TAKEN_FOR_FAMILIES, findAthleteOfAccount, requireAccount } from "../accounts";
import type { Operation } from "../api";
import { ATHLETE_CHANGES, ATHLETE_PATH, CONFIRMATION, updateAthlete } from "../athlete_update";
import { STATUSES_WHERE_A_FAMILY_CHANGES_THE_CLUB } from "../competing_club";
import { STATUSES_THAT_ADMIT_CHANGES_OF_A_FAMILY } from "../registrations";
import { readBody, validate } from "../validation";

export const update_my_athlete: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const { id } = await requireAccount(call);
  const { athlete_id, confirm_withdrawal, ...changes } = validate(http, ATHLETE_PATH, { sent, fields: ATHLETE_CHANGES }, CONFIRMATION);

  const updated = storage.transactionSync(() =>
    updateAthlete(sql, findAthleteOfAccount(sql, athlete_id, id), changes, {
      isConfirmed: confirm_withdrawal,
      statusesThatAdmitChanges: STATUSES_THAT_ADMIT_CHANGES_OF_A_FAMILY,
      statusesThatChangeTheClub: STATUSES_WHERE_A_FAMILY_CHANGES_THE_CLUB,
      refusalOfTakenCi: CI_TAKEN_FOR_FAMILIES,
    }),
  );
  return http.json(updated);
};
