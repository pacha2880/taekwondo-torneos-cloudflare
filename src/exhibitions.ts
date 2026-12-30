import { canSeeTournament, type Requester } from "./access";
import { BRACKET_COLUMNS, type StoredBracket } from "./bracket_view";
import { findMedalists, findMedals } from "./medals";
import { Problem } from "./problems";

type FirstRoundMatch = { athlete_red_id: number | null; athlete_blue_id: number | null };

const findFirstRounds = (sql: SqlStorage, tournamentId: number) =>
  sql
    .exec<FirstRoundMatch>(
      `SELECT athlete_red_id, athlete_blue_id
      FROM brackets JOIN matches ON bracket_id = brackets.id
      WHERE category_id IS NULL AND tournament_id = ? AND round_number = 1`,
      tournamentId,
    )
    .toArray();

export function findCandidates(sql: SqlStorage, tournamentId: number) {
  const champions = findMedals(sql, tournamentId).flatMap(({ gold, without_fight, category_id, category_name }) => (without_fight && gold !== null ? [{ athleteId: gold, category_id, category_name }] : []));
  const athletes = findMedalists(sql, champions.map(({ athleteId }) => athleteId));
  const firstRounds = findFirstRounds(sql, tournamentId);
  return champions.map(({ athleteId, ...category }) => ({
    ...athletes.get(athleteId)!,
    ...category,
    exhibition_brackets: firstRounds.filter(({ athlete_red_id, athlete_blue_id }) => athlete_red_id === athleteId || athlete_blue_id === athleteId).length,
  }));
}

export function findExhibition(sql: SqlStorage, bracketId: number, requester: Requester | null) {
  const found = sql
    .exec<StoredBracket & { status: string }>(
      `SELECT ${BRACKET_COLUMNS}, status FROM brackets JOIN tournaments ON tournaments.id = tournament_id WHERE category_id IS NULL AND brackets.id = ?`,
      bracketId,
    )
    .toArray()[0];
  if (!found || !canSeeTournament(found.status, requester)) throw new Problem(404, "Llave de exhibición no encontrada");
  return found;
}

export const findExhibitionsOfTournament = (sql: SqlStorage, tournamentId: number) =>
  sql.exec<StoredBracket>(`SELECT ${BRACKET_COLUMNS} FROM brackets WHERE category_id IS NULL AND tournament_id = ? ORDER BY id`, tournamentId).toArray();
