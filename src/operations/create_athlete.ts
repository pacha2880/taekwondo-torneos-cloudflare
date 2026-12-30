import { requireRole } from "../access";
import type { Operation } from "../api";
import { NEW_ATHLETE_FIELDS, requireFreeCi, saveNewAthlete } from "../athletes";
import { findClub } from "../clubs";
import { readBody, validate } from "../validation";

export const create_athlete: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const athlete = validate(http, {}, { sent, fields: NEW_ATHLETE_FIELDS });

  const created = storage.transactionSync(() => {
    findClub(sql, athlete.club_id);
    requireFreeCi(sql, athlete.ci, null);
    return saveNewAthlete(sql, athlete, null);
  });
  return http.json(created, 201);
};
