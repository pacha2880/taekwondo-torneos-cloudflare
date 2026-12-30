import type { Operation } from "../api";
import { findMedalists, findMedals } from "../medals";
import { calculateOnce, requirePublishedResults } from "../published_results";
import { integer, validate } from "../validation";

function calculatePodiums(sql: SqlStorage, tournamentId: number) {
  const podiums = findMedals(sql, tournamentId);
  const medalistIds = podiums.flatMap(({ gold, silver, bronze }) => [gold, silver, bronze]).filter((athleteId) => athleteId !== null);
  const medalistById = findMedalists(sql, medalistIds);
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
