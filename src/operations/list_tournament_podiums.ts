import type { Operation } from "../api";
import { findMedals } from "../medals";
import { calculateOnce, requirePublishedResults } from "../published_results";
import { integer, validate } from "../validation";

type Medalist = { id: number; name: string; club_id: number; club_name: string };

function calculatePodiums(sql: SqlStorage, tournamentId: number) {
  const podiums = findMedals(sql, tournamentId);
  const medalistIds = podiums.flatMap(({ gold, silver, bronze }) => [gold, silver, bronze]).filter((athleteId) => athleteId !== null);
  const medalists = sql
    .exec<Medalist>(
      `SELECT athletes.id, athletes.name, club_id, clubs.name AS club_name
      FROM athletes JOIN clubs ON clubs.id = club_id
      WHERE athletes.id IN (SELECT value FROM json_each(?))`,
      JSON.stringify(medalistIds),
    )
    .toArray();
  const medalistById = new Map(medalists.map((medalist) => [medalist.id, medalist]));
  const medalist = (athleteId: number | null) => (athleteId === null ? null : medalistById.get(athleteId)!);

  return podiums.map(({ has_bracket, ...podium }) => ({ ...podium, gold: medalist(podium.gold), silver: medalist(podium.silver), bronze: medalist(podium.bronze) }));
}

export const list_tournament_podiums: Operation = ({ http, storage, liveBoards }) => {
  const { sql } = storage;
  const { tournament_id } = validate(http, { tournament_id: integer() });
  const podiums = liveBoards.saveWhatIsNotShown(() => {
    requirePublishedResults(sql, tournament_id);
    return calculateOnce(sql, tournament_id, "podiums", () => calculatePodiums(sql, tournament_id));
  });
  return http.json(podiums);
};
