import type { Operation } from "../api";
import { IS_FESTIVAL_IN_SQL } from "../festival";
import { findMedals } from "../medals";
import { calculateOnce, requirePublishedResults } from "../published_results";
import { integer, validate } from "../validation";

function calculateRanking(sql: SqlStorage, tournamentId: number) {
  const awards = findMedals(sql, tournamentId).flatMap(({ gold, silver, bronze, without_fight, has_bracket }) => [
    { athlete_id: gold, counts_as: without_fight && !has_bracket ? "without_fight" : "gold" },
    { athlete_id: silver, counts_as: "silver" },
    { athlete_id: bronze, counts_as: "bronze" },
  ]);
  return sql
    .exec(
      `WITH awards AS (
        SELECT value ->> 'athlete_id' AS athlete_id, value ->> 'counts_as' AS counts_as FROM json_each(?)
        UNION ALL
        SELECT athlete_id, 'festival'
        FROM categories
        JOIN age_divisions ON age_divisions.id = age_division_id
        JOIN registrations ON category_id = categories.id
        WHERE categories.tournament_id = ? AND ${IS_FESTIVAL_IN_SQL}
      )
      SELECT club_id, clubs.name AS club_name,
        sum(CASE counts_as
          WHEN 'gold' THEN points_gold
          WHEN 'silver' THEN points_silver
          WHEN 'bronze' THEN points_bronze
          WHEN 'without_fight' THEN points_without_fight
          WHEN 'festival' THEN points_festival
        END) AS points,
        sum(counts_as = 'gold') AS gold,
        sum(counts_as = 'silver') AS silver,
        sum(counts_as = 'bronze') AS bronze,
        sum(counts_as = 'without_fight') AS without_fight,
        sum(counts_as = 'festival') AS festival
      FROM awards
      JOIN athletes ON athletes.id = athlete_id
      JOIN clubs ON clubs.id = club_id
      JOIN tournaments ON tournaments.id = ?
      GROUP BY club_id
      ORDER BY points DESC, gold DESC, silver DESC, bronze DESC, club_name`,
      JSON.stringify(awards),
      tournamentId,
      tournamentId,
    )
    .toArray();
}

export const get_tournament_ranking: Operation = ({ http, storage, liveBoards }) => {
  const { sql } = storage;
  const { tournament_id } = validate(http, { tournament_id: integer() });
  const ranking = liveBoards.saveWhatIsNotShown(() => {
    requirePublishedResults(sql, tournament_id);
    return calculateOnce(sql, tournament_id, "ranking", () => calculateRanking(sql, tournament_id));
  });
  return http.json(ranking);
};
