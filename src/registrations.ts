import { ATHLETE_COLUMNS, showAthletes, type StoredAthlete } from "./athletes";
import { CATEGORY_COLUMNS, type ListedCategory, showCategories } from "./category_view";
import { IS_FESTIVAL_IN_SQL } from "./festival";
import { Problem } from "./problems";
import { whereAll } from "./sql_filters";
import { shownOption } from "./stored_values";
import { currentStatus, type StoredTournament } from "./tournament";

type StoredRegistration = {
  id: number;
  athlete_id: number;
  category_id: number;
  weigh_in_status: string;
  poomsae_absence: string | null;
  first_weight_kg: number | null;
  second_weight_kg: number | null;
  registered_by_account_id: number | null;
};

type RegistrationWithTournament = {
  id: number;
  athlete_id: number;
  category_id: number;
  weigh_in_status: string;
  poomsae_absence: string | null;
  tournament_id: number;
  discipline: string;
  min_weight: number | null;
  max_weight: number | null;
  status: string;
  registration_deadline: string | null;
  correction_window_minutes: number;
};

export const STATUSES_THAT_ADMIT_CHANGES = ["REGISTRATION_OPEN", "WEIGH_IN"];

export const STATUSES_THAT_ADMIT_CHANGES_OF_A_FAMILY = ["REGISTRATION_OPEN"];

export const INITIAL_WEIGH_IN_STATUS_IN_SQL = `iif(discipline = 'POOMSAE' OR ${IS_FESTIVAL_IN_SQL}, 'NOT_REQUIRED', 'PENDING')`;

export function requireOpenRegistrations(tournament: Pick<StoredTournament, "status" | "registration_deadline">, statusesThatAdmitChanges = STATUSES_THAT_ADMIT_CHANGES) {
  if (!statusesThatAdmitChanges.includes(currentStatus(tournament))) throw new Problem(409, "Las inscripciones no están abiertas");
}

export const registrationNotFound = () => new Problem(404, "Inscripción no encontrada");

export const deleteRegistration = (sql: SqlStorage, registrationId: number) => sql.exec("DELETE FROM registrations WHERE id = ?", registrationId);

export function findRegistration(sql: SqlStorage, registrationId: number) {
  const registration = sql
    .exec<RegistrationWithTournament>(
      `SELECT registrations.id, athlete_id, category_id, weigh_in_status, poomsae_absence, tournament_id, discipline, min_weight, max_weight, status, registration_deadline, correction_window_minutes
      FROM registrations
      JOIN categories ON categories.id = category_id
      JOIN tournaments ON tournaments.id = tournament_id
      WHERE registrations.id = ?`,
      registrationId,
    )
    .toArray()[0];
  if (!registration) throw registrationNotFound();
  return registration;
}

function markThoseWithBracket(sql: SqlStorage, categories: Omit<ListedCategory, "has_bracket">[]) {
  const ids = JSON.stringify([...new Set(categories.map(({ id }) => id))]);
  const brackets = sql.exec<{ category_id: number }>("SELECT category_id FROM brackets WHERE category_id IN (SELECT value FROM json_each(?))", ids).toArray();
  const idsWithBracket = new Set(brackets.map(({ category_id }) => category_id));
  return categories.map((category) => ({ ...category, has_bracket: Number(idsWithBracket.has(category.id)) }));
}

const jsonObjectOf = (table: string, columns: string[]) => `json_object(${columns.map((column) => `'${column}', ${table}.${column}`).join(", ")})`;

export function showRegistrations(sql: SqlStorage, { id, category_id, tournament_id, account_id }: { id?: number; category_id?: number; tournament_id?: number; account_id?: number }) {
  const { where, values } = whereAll([
    { condition: "registrations.id = ?", value: id },
    { condition: "categories.id = ?", value: category_id },
    { condition: "categories.tournament_id = ?", value: tournament_id },
    { condition: "athletes.account_id = ?", value: account_id },
  ]);
  const registrations = sql
    .exec<StoredRegistration & { athlete: string; category: string }>(
      `SELECT registrations.id, athlete_id, category_id, weigh_in_status, poomsae_absence, first_weight_kg, second_weight_kg, registered_by_account_id,
        ${jsonObjectOf("athletes", ATHLETE_COLUMNS)} AS athlete, ${jsonObjectOf("categories", [...CATEGORY_COLUMNS, "age_division_id"])} AS category
      FROM registrations
      JOIN categories ON categories.id = category_id
      JOIN athletes ON athletes.id = athlete_id
      ${where}`,
      ...values,
    )
    .toArray()
    .sort((one, other) => one.id - other.id);
  const athletes = showAthletes(sql, registrations.map(({ athlete }) => JSON.parse(athlete) as StoredAthlete));
  const categories = showCategories(sql, markThoseWithBracket(sql, registrations.map(({ category }) => JSON.parse(category))));
  return registrations.map((registration, position) => ({
    ...registration,
    athlete: athletes[position]!,
    category: categories[position]!,
    weigh_in_status: shownOption(registration.weigh_in_status),
    poomsae_absence: registration.poomsae_absence && shownOption(registration.poomsae_absence),
  }));
}

export const showRegistration = (sql: SqlStorage, id: number) => showRegistrations(sql, { id })[0]!;
