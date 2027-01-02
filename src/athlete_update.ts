import { ATHLETE_FIELDS, ciOrDeclaration, declaresNoCi, requireFreeCi, showSavedAthlete, type StoredAthlete } from "./athletes";
import { findClub } from "./clubs";
import { changeCompetingClub } from "./competing_club";
import { refitRegistrations } from "./registration_refit";
import { storedOption } from "./stored_values";
import { type Accepted, integer, optional, readEvenIfMissing, unchangedIfNull, yesOrNo } from "./validation";

export const ATHLETE_PATH = { athlete_id: integer() };

export const ATHLETE_CHANGES = {
  name: unchangedIfNull(ATHLETE_FIELDS.name),
  ci: readEvenIfMissing(ciOrDeclaration, (received) => (declaresNoCi(received) === true ? null : undefined)),
  has_no_ci: ATHLETE_FIELDS.has_no_ci,
  birth_date: unchangedIfNull(ATHLETE_FIELDS.birth_date),
  gender: unchangedIfNull(ATHLETE_FIELDS.gender),
  grade: unchangedIfNull(ATHLETE_FIELDS.grade),
  weight_kg: unchangedIfNull(ATHLETE_FIELDS.weight_kg),
  height_cm: optional(ATHLETE_FIELDS.height_cm, undefined),
  club_id: unchangedIfNull(ATHLETE_FIELDS.club_id),
};

export const CONFIRMATION = { confirm_withdrawal: optional(yesOrNo, false) };

type Changes = { [Name in keyof typeof ATHLETE_CHANGES]: Accepted<(typeof ATHLETE_CHANGES)[Name]> };
type Permissions = { isConfirmed: boolean; statusesThatAdmitChanges: string[]; statusesThatChangeTheClub: string[]; refusalOfTakenCi?: string };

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

export function updateAthlete(sql: SqlStorage, saved: StoredAthlete, changes: Changes, { isConfirmed, statusesThatAdmitChanges, statusesThatChangeTheClub, refusalOfTakenCi }: Permissions) {
  const athlete: StoredAthlete = {
    ...saved,
    name: changes.name ?? saved.name,
    ci: changes.ci === undefined ? saved.ci : changes.ci,
    birth_date: changes.birth_date ?? saved.birth_date,
    gender: changes.gender ? storedOption(changes.gender) : saved.gender,
    grade: changes.grade ? storedOption(changes.grade) : saved.grade,
    weight_kg: changes.weight_kg ?? saved.weight_kg,
    height_cm: changes.height_cm === undefined ? saved.height_cm : changes.height_cm,
    club_id: changes.club_id ?? saved.club_id,
  };
  findClub(sql, athlete.club_id);
  requireFreeCi(sql, athlete.ci, athlete.id, refusalOfTakenCi);
  const mayNotFit = DECIDE_THE_CATEGORY.some((name) => athlete[name] !== saved[name]);
  const { moved_registrations, withdrawn_category_ids } = mayNotFit ? refitRegistrations(sql, athlete, isConfirmed, statusesThatAdmitChanges) : { moved_registrations: [], withdrawn_category_ids: [] };
  if (athlete.club_id !== saved.club_id) changeCompetingClub(sql, athlete, statusesThatChangeTheClub);
  saveAthlete(sql, athlete);
  return showSavedAthlete(sql, athlete, moved_registrations, withdrawn_category_ids);
}
