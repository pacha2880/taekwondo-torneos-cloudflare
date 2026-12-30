import { Problem } from "./problems";
import { shownOption } from "./stored_values";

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

export const ATHLETE_COLUMNS = "id, name, ci, birth_date, gender, grade, weight_kg, height_cm, club_id, account_id";

export function findAthlete(sql: SqlStorage, athleteId: number) {
  const athlete = sql.exec<StoredAthlete>(`SELECT ${ATHLETE_COLUMNS} FROM athletes WHERE id = ?`, athleteId).toArray()[0];
  if (!athlete) throw new Problem(404, "Atleta no encontrado");
  return athlete;
}

export function showAthletes(sql: SqlStorage, athletes: StoredAthlete[]) {
  const clubIds = JSON.stringify([...new Set(athletes.map(({ club_id }) => club_id))]);
  const clubs = sql.exec<Club>("SELECT id, name FROM clubs WHERE id IN (SELECT value FROM json_each(?))", clubIds).toArray();
  const clubById = new Map(clubs.map((club) => [club.id, club]));
  return athletes.map((athlete) => ({ ...athlete, gender: shownOption(athlete.gender), grade: shownOption(athlete.grade), club: clubById.get(athlete.club_id)! }));
}
