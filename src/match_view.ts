import { competingClubInSql } from "./competing_club";
import { isDisqualifiedInSql } from "./disqualification";
import { shownOption, shownTime } from "./stored_values";

type StoredMatch = {
  id: number;
  round_number: number;
  slot: number;
  athlete_red_id: number | null;
  athlete_blue_id: number | null;
  status: string;
  phase: string;
  area_id: number | null;
  queue_position: number | null;
  athlete_red_disqualified: number;
  athlete_blue_disqualified: number;
  red_inspected: number;
  blue_inspected: number;
  winner_id: number | null;
  forfeited_athlete_id: number | null;
  finished_at: string | null;
  win_method: string | null;
};
type Place = { bracket_id: number; red_club_id: number | null; blue_club_id: number | null };
type StoredRound = { match_id: number; round_number: number; red_points: number; blue_points: number };

export type MatchWithPlace = ReturnType<typeof showMatchesWithPlace>[number];

export function showMatchesWithPlace(sql: SqlStorage, column: "id" | "bracket_id" | "area_id", wanted: number | number[]) {
  const [condition, value] = Array.isArray(wanted) ? ["IN (SELECT value FROM json_each(?))", JSON.stringify(wanted)] : ["= ?", wanted];
  const matches = sql.exec<StoredMatch & Place>(
    `SELECT matches.id, matches.round_number, matches.slot,
      matches.athlete_red_id, red.name AS athlete_red_name,
      matches.athlete_blue_id, blue.name AS athlete_blue_name,
      coalesce(${isDisqualifiedInSql("red_registration.weigh_in_status")}, 0) AS athlete_red_disqualified,
      coalesce(${isDisqualifiedInSql("blue_registration.weigh_in_status")}, 0) AS athlete_blue_disqualified,
      matches.winner_id, winner.name AS winner_name,
      matches.next_match_id, matches.forfeited_athlete_id, matches.status, matches.area_id, matches.queue_position, matches.phase,
      matches.red_inspected, matches.blue_inspected, matches.finished_at, matches.win_method,
      matches.bracket_id,
      coalesce(red_registration.club_id, ${competingClubInSql("red.id", "brackets.tournament_id")}) AS red_club_id,
      coalesce(blue_registration.club_id, ${competingClubInSql("blue.id", "brackets.tournament_id")}) AS blue_club_id
    FROM matches
    JOIN brackets ON brackets.id = matches.bracket_id
    LEFT JOIN athletes AS red ON red.id = matches.athlete_red_id
    LEFT JOIN athletes AS blue ON blue.id = matches.athlete_blue_id
    LEFT JOIN athletes AS winner ON winner.id = matches.winner_id
    LEFT JOIN registrations AS red_registration ON red_registration.athlete_id = red.id AND red_registration.category_id = brackets.category_id
    LEFT JOIN registrations AS blue_registration ON blue_registration.athlete_id = blue.id AND blue_registration.category_id = brackets.category_id
    WHERE matches.${column} ${condition}
    ORDER BY matches.id`,
    value,
  ).toArray();

  const rounds = sql.exec<StoredRound>(
    `SELECT round_scores.id, match_id, round_scores.round_number, red_points, blue_points, round_winner_id
    FROM round_scores JOIN matches ON matches.id = match_id
    WHERE matches.${column} ${condition}
    ORDER BY round_scores.round_number`,
    value,
  ).toArray();
  const roundsByMatch = Map.groupBy(rounds, ({ match_id }) => match_id);

  return matches.map(({ bracket_id, red_club_id, blue_club_id, ...match }) => {
    const round_scores = roundsByMatch.get(match.id) ?? [];
    const isPending = match.status === "PENDING";
    const shown = {
      ...match,
      athlete_red_disqualified: match.athlete_red_disqualified === 1,
      athlete_blue_disqualified: match.athlete_blue_disqualified === 1,
      status: shownOption(match.status),
      round_scores,
      in_combat: isPending && round_scores.length > 0,
      phase: isPending ? shownOption(match.phase) : null,
      red_inspected: match.red_inspected === 1,
      blue_inspected: match.blue_inspected === 1,
      finished_at: match.finished_at && shownTime(match.finished_at),
      win_method: match.win_method && shownOption(match.win_method),
    };
    return { match: shown, place: { bracket_id, red_club_id, blue_club_id, finished_at: match.finished_at } };
  });
}

export const showMatches = (sql: SqlStorage, column: "id" | "bracket_id", value: number) => showMatchesWithPlace(sql, column, value).map(({ match }) => match);
