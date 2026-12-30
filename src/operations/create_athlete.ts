import { requireRole } from "../access";
import type { Operation } from "../api";
import { ATHLETE_COLUMNS, ATHLETE_FIELDS, requireFreeCi, showSavedAthlete, type StoredAthlete } from "../athletes";
import { findClub } from "../clubs";
import { storedOption } from "../stored_values";
import { optional, readBody, validate } from "../validation";

const FIELDS = { ...ATHLETE_FIELDS, ci: optional(ATHLETE_FIELDS.ci, null), height_cm: optional(ATHLETE_FIELDS.height_cm, null) };

export const create_athlete: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { name, ci, birth_date, gender, grade, weight_kg, height_cm, club_id } = validate(http, {}, { sent, fields: FIELDS });

  const created = storage.transactionSync(() => {
    findClub(sql, club_id);
    requireFreeCi(sql, ci, null);
    const athlete = sql
      .exec<StoredAthlete>(
        `INSERT INTO athletes (name, ci, birth_date, gender, grade, weight_kg, height_cm, club_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${ATHLETE_COLUMNS.join(", ")}`,
        name,
        ci,
        birth_date,
        storedOption(gender),
        storedOption(grade),
        weight_kg,
        height_cm,
        club_id,
      )
      .one();
    return showSavedAthlete(sql, athlete, [], []);
  });
  return http.json(created, 201);
};
