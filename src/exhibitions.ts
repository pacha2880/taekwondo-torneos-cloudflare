import { findMedalists, findMedals } from "./medals";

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
