import { findAthlete, showAthletes } from "./athletes";
import { showCategoriesWithIds } from "./category_view";
import { IS_FESTIVAL_IN_SQL } from "./festival";
import { Problem } from "./problems";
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
  tournament_id: number;
  discipline: string;
  min_weight: number | null;
  max_weight: number | null;
  status: string;
  registration_deadline: string | null;
};

const STATUSES_THAT_ADMIT_CHANGES = ["REGISTRATION_OPEN", "WEIGH_IN"];

export const INITIAL_WEIGH_IN_STATUS_IN_SQL = `iif(discipline = 'POOMSAE' OR ${IS_FESTIVAL_IN_SQL}, 'NOT_REQUIRED', 'PENDING')`;

export function requireOpenRegistrations(tournament: Pick<StoredTournament, "status" | "registration_deadline">) {
  if (!STATUSES_THAT_ADMIT_CHANGES.includes(currentStatus(tournament))) throw new Problem(409, "Las inscripciones no están abiertas");
}

export function findRegistration(sql: SqlStorage, registrationId: number) {
  const registration = sql
    .exec<RegistrationWithTournament>(
      `SELECT registrations.id, athlete_id, category_id, weigh_in_status, tournament_id, discipline, min_weight, max_weight, status, registration_deadline
      FROM registrations
      JOIN categories ON categories.id = category_id
      JOIN tournaments ON tournaments.id = tournament_id
      WHERE registrations.id = ?`,
      registrationId,
    )
    .toArray()[0];
  if (!registration) throw new Problem(404, "Inscripción no encontrada");
  return registration;
}

export function showRegistration(sql: SqlStorage, registrationId: number) {
  const registration = sql
    .exec<StoredRegistration>(
      "SELECT id, athlete_id, category_id, weigh_in_status, poomsae_absence, first_weight_kg, second_weight_kg, registered_by_account_id FROM registrations WHERE id = ?",
      registrationId,
    )
    .one();
  return {
    ...registration,
    athlete: showAthletes(sql, [findAthlete(sql, registration.athlete_id)])[0]!,
    category: showCategoriesWithIds(sql, [registration.category_id])[0]!,
    weigh_in_status: shownOption(registration.weigh_in_status),
    poomsae_absence: registration.poomsae_absence && shownOption(registration.poomsae_absence),
  };
}
