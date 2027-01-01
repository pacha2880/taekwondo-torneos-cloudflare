import type { StoredAthlete } from "./athletes";
import { currentStatus, type StoredTournament } from "./tournament";

export const STATUSES_WHERE_A_FAMILY_CHANGES_THE_CLUB = ["REGISTRATION_OPEN"];

export const STATUSES_WHERE_AN_ADMIN_CHANGES_THE_CLUB = ["REGISTRATION_OPEN", "WEIGH_IN", "IN_PROGRESS"];

export const competingClubInSql = (athleteId: string, tournamentId: string) =>
  `(SELECT competing.club_id FROM registrations AS competing JOIN categories AS competed ON competed.id = competing.category_id
    WHERE competing.athlete_id = ${athleteId} AND competed.tournament_id = ${tournamentId} LIMIT 1)`;

type Enrollment = Pick<StoredTournament, "status" | "registration_deadline"> & { registration_id: number };

export function changeCompetingClub(sql: SqlStorage, { id, club_id }: StoredAthlete, statusesThatChangeTheClub: string[]) {
  const enrollments = sql
    .exec<Enrollment>(
      `SELECT registrations.id AS registration_id, status, registration_deadline
      FROM registrations
      JOIN categories ON categories.id = category_id
      JOIN tournaments ON tournaments.id = tournament_id
      WHERE athlete_id = ?`,
      id,
    )
    .toArray();
  for (const { registration_id, ...tournament } of enrollments)
    if (statusesThatChangeTheClub.includes(currentStatus(tournament))) sql.exec("UPDATE registrations SET club_id = ? WHERE id = ?", club_id, registration_id);
}
