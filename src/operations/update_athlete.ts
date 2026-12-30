import { requireRole } from "../access";
import type { Operation } from "../api";
import { ATHLETE_FIELDS, findAthlete, requireFreeCi, showSavedAthlete, type StoredAthlete } from "../athletes";
import { findClub } from "../clubs";
import { refitRegistrations } from "../registration_refit";
import { storedOption } from "../stored_values";
import { integer, optional, readBody, unchangedIfNull, validate, yesOrNo } from "../validation";

const FIELDS = {
  name: unchangedIfNull(ATHLETE_FIELDS.name),
  ci: optional(ATHLETE_FIELDS.ci, undefined),
  birth_date: unchangedIfNull(ATHLETE_FIELDS.birth_date),
  gender: unchangedIfNull(ATHLETE_FIELDS.gender),
  grade: unchangedIfNull(ATHLETE_FIELDS.grade),
  weight_kg: unchangedIfNull(ATHLETE_FIELDS.weight_kg),
  height_cm: optional(ATHLETE_FIELDS.height_cm, undefined),
  club_id: unchangedIfNull(ATHLETE_FIELDS.club_id),
};

const DECIDE_THE_CATEGORY = ["gender", "weight_kg", "grade", "birth_date"] as const;

const saveAthlete = (sql: SqlStorage, { id, name, ci, birth_date, gender, grade, weight_kg, height_cm, club_id }: StoredAthlete) =>
  sql.exec(
    "UPDATE athletes SET name = ?, ci = ?, birth_date = ?, gender = ?, grade = ?, weight_kg = ?, height_cm = ?, club_id = ? WHERE id = ?",
    name,
    ci,
    birth_date,
    gender,
    grade,
    weight_kg,
    height_cm,
    club_id,
    id,
  );

export const update_athlete: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { athlete_id, confirm_withdrawal, ...fields } = validate(http, { athlete_id: integer() }, { sent, fields: FIELDS }, { confirm_withdrawal: optional(yesOrNo, false) });

  const updated = storage.transactionSync(() => {
    const saved = findAthlete(sql, athlete_id);
    const athlete: StoredAthlete = {
      ...saved,
      name: fields.name ?? saved.name,
      ci: fields.ci === undefined ? saved.ci : fields.ci,
      birth_date: fields.birth_date ?? saved.birth_date,
      gender: fields.gender ? storedOption(fields.gender) : saved.gender,
      grade: fields.grade ? storedOption(fields.grade) : saved.grade,
      weight_kg: fields.weight_kg ?? saved.weight_kg,
      height_cm: fields.height_cm === undefined ? saved.height_cm : fields.height_cm,
      club_id: fields.club_id ?? saved.club_id,
    };
    findClub(sql, athlete.club_id);
    requireFreeCi(sql, athlete.ci, athlete_id);
    const mayNotFit = DECIDE_THE_CATEGORY.some((name) => athlete[name] !== saved[name]);
    const { moved_registrations, withdrawn_category_ids } = mayNotFit ? refitRegistrations(sql, athlete, confirm_withdrawal) : { moved_registrations: [], withdrawn_category_ids: [] };
    saveAthlete(sql, athlete);
    return showSavedAthlete(sql, athlete, moved_registrations, withdrawn_category_ids);
  });
  return http.json(updated);
};
