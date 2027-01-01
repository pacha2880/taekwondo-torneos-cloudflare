import { GENDERS, SHOWN_GRADES } from "./category_structure";
import { date } from "./dates";
import { Problem } from "./problems";
import { shownOption, storedOption } from "./stored_values";
import { compareByLetterCode } from "./text_order";
import { comparableName } from "./text_search";
import { type Accepted, integer, oneOf, optional, orNull, readEvenIfMissing, type Received, Refusal, text, yesOrNo } from "./validation";
import { weightOfAPerson } from "./weight";

export type StoredAthlete = {
  id: number;
  name: string;
  ci: string | null;
  birth_date: string;
  gender: string;
  grade: string;
  weight_kg: number;
  height_cm: number | null;
  club_id: number;
  account_id: number | null;
};
type Club = { id: number; name: string };
type MovedRegistration = { registration_id: number; category_id: number };

const CI = /^[0-9]{5,9}(-[0-9A-Z]{2})?$/;
const trimmedText = text({ minimum: 0, maximum: Infinity, trimmed: true });

function ciOrNull(input: unknown) {
  const sent = trimmedText(input);
  if (sent instanceof Refusal) return sent;
  const ci = sent.toUpperCase();
  if (ci === "") return null;
  return CI.test(ci) ? ci : new Refusal("value_error", "El CI debe tener de 5 a 9 dígitos y, si corresponde, un complemento (ej. 1234567-1A)", { error: {} });
}

const declaration = optional(orNull(yesOrNo), null);

export const declaresNoCi = (received: Received) => declaration(received.get("has_no_ci") ?? null);

export function ciOrDeclaration(input: unknown, received: Received) {
  const ci = input === null ? null : ciOrNull(input);
  const isDeclared = declaresNoCi(received);
  if (ci instanceof Refusal || isDeclared instanceof Refusal) return ci;
  if (ci !== null && isDeclared) return new Refusal("value_error", "Si no tiene CI, deja el CI vacío", { error: {} });
  if (ci === null && !isDeclared) return new Refusal("value_error", "Escribe el CI o marca que no tiene", { error: {} });
  return ci;
}

export const ATHLETE_FIELDS = {
  name: text({ minimum: 1, maximum: 120, trimmed: true }),
  ci: readEvenIfMissing(ciOrDeclaration, (received) => ciOrDeclaration(null, received)),
  has_no_ci: declaration,
  birth_date: date,
  gender: oneOf(GENDERS),
  grade: oneOf(SHOWN_GRADES),
  weight_kg: weightOfAPerson,
  height_cm: orNull(integer(50, 250)),
  club_id: integer(1),
};

export const NEW_ATHLETE_FIELDS = { ...ATHLETE_FIELDS, height_cm: optional(ATHLETE_FIELDS.height_cm, null) };

type NewAthlete = { [Name in keyof typeof NEW_ATHLETE_FIELDS]: Accepted<(typeof NEW_ATHLETE_FIELDS)[Name]> };

export const ATHLETE_COLUMNS = ["id", "name", "ci", "birth_date", "gender", "grade", "weight_kg", "height_cm", "club_id", "account_id"];

export const byNameAndId = (one: StoredAthlete, other: StoredAthlete) => compareByLetterCode(one.name, other.name) || one.id - other.id;

export const athleteNotFound = () => new Problem(404, "Atleta no encontrado");

export function findAthlete(sql: SqlStorage, athleteId: number) {
  const athlete = sql.exec<StoredAthlete>(`SELECT ${ATHLETE_COLUMNS.join(", ")} FROM athletes WHERE id = ?`, athleteId).toArray()[0];
  if (!athlete) throw athleteNotFound();
  return athlete;
}

export function showAthletes(sql: SqlStorage, athletes: StoredAthlete[]) {
  const clubIds = JSON.stringify([...new Set(athletes.map(({ club_id }) => club_id))]);
  const clubs = sql.exec<Club>("SELECT id, name FROM clubs WHERE id IN (SELECT value FROM json_each(?))", clubIds).toArray();
  const clubById = new Map(clubs.map((club) => [club.id, club]));
  return athletes.map((athlete) => ({ ...athlete, gender: shownOption(athlete.gender), grade: shownOption(athlete.grade), club: clubById.get(athlete.club_id)! }));
}

export function requireFreeCi(sql: SqlStorage, ci: string | null, ownerId: number | null, refusal = "Ya existe un atleta con ese CI") {
  const owners = sql.exec<{ id: number }>("SELECT id FROM athletes WHERE ci = ?", ci).toArray();
  if (owners.some(({ id }) => id !== ownerId)) throw new Problem(409, refusal);
}

const findSimilarIds = (sql: SqlStorage, { id, name, ci, birth_date }: StoredAthlete) =>
  sql
    .exec<Pick<StoredAthlete, "id" | "name" | "ci">>("SELECT id, name, ci FROM athletes WHERE birth_date = ?", birth_date)
    .toArray()
    .filter((other) => other.id !== id && (ci === null || other.ci === null) && comparableName(other.name) === comparableName(name))
    .map((other) => other.id)
    .sort((one, other) => one - other);

export const showSavedAthlete = (sql: SqlStorage, athlete: StoredAthlete, moved_registrations: MovedRegistration[], withdrawn_category_ids: number[]) => ({
  ...showAthletes(sql, [athlete])[0]!,
  similar_athlete_ids: findSimilarIds(sql, athlete),
  moved_registrations,
  withdrawn_category_ids,
});

export function saveNewAthlete(sql: SqlStorage, { name, ci, birth_date, gender, grade, weight_kg, height_cm, club_id }: NewAthlete, accountId: number | null) {
  const athlete = sql
    .exec<StoredAthlete>(
      `INSERT INTO athletes (name, ci, birth_date, gender, grade, weight_kg, height_cm, club_id, account_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${ATHLETE_COLUMNS.join(", ")}`,
      name,
      ci,
      birth_date,
      storedOption(gender),
      storedOption(grade),
      weight_kg,
      height_cm,
      club_id,
      accountId,
    )
    .one();
  return showSavedAthlete(sql, athlete, [], []);
}
