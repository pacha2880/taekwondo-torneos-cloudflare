import { canSeeTournament, type Requester } from "./access";
import { Problem } from "./problems";
import { shownOption, shownTime, storedNow } from "./stored_values";
import { text } from "./validation";

export const tournamentNotFound = () => new Problem(404, "Torneo no encontrado");

export type StoredTournament = {
  id: number;
  name: string;
  date: string;
  status: string;
  registration_deadline: string | null;
  matches_start_at: string | null;
  match_duration_minutes: number;
};

export const TOURNAMENT_COLUMNS = `id, name, date, location, status, registration_deadline, matches_start_at, match_duration_minutes, correction_window_minutes,
  points_gold, points_silver, points_bronze, points_without_fight, points_festival`;

export const isPast = (deadline: string) => deadline <= storedNow();

export function currentStatus({ status, registration_deadline }: Pick<StoredTournament, "status" | "registration_deadline">) {
  const hasClosedRegistration = status === "REGISTRATION_OPEN" && registration_deadline !== null && isPast(registration_deadline);
  return hasClosedRegistration ? "WEIGH_IN" : status;
}

export const showTournament = (tournament: StoredTournament) => ({
  ...tournament,
  status: shownOption(currentStatus(tournament)),
  registration_deadline: tournament.registration_deadline && shownTime(tournament.registration_deadline),
  matches_start_at: tournament.matches_start_at && shownTime(tournament.matches_start_at),
});

export function findTournament(sql: SqlStorage, tournamentId: number) {
  const tournament = sql.exec<StoredTournament>(`SELECT ${TOURNAMENT_COLUMNS} FROM tournaments WHERE id = ?`, tournamentId).toArray()[0];
  if (!tournament) throw tournamentNotFound();
  return tournament;
}

export function findVisibleTournament(sql: SqlStorage, tournamentId: number, requester: Requester | null) {
  const tournament = findTournament(sql, tournamentId);
  if (!canSeeTournament(tournament.status, requester)) throw tournamentNotFound();
  return tournament;
}

export const saveTournamentStatus = (sql: SqlStorage, tournamentId: number, status: string) =>
  sql.exec<StoredTournament>(`UPDATE tournaments SET status = ? WHERE id = ? RETURNING ${TOURNAMENT_COLUMNS}`, status, tournamentId).one();

export const newNameOrLocation = text({ minimum: 1, maximum: 150, trimmed: true });
