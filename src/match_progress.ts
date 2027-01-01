import { Problem } from "./problems";
import { storedNow } from "./stored_values";
import { oneOf } from "./validation";

type Place = { slot: number; next_match_id: number | null };
type BracketMatch = Place & {
  id: number;
  round_number: number;
  status: string;
  athlete_red_id: number | null;
  athlete_blue_id: number | null;
};

type FoughtMatch = Place & {
  winner_id: number | null;
  id: number;
  bracket_id: number;
  status: string;
  athlete_red_id: number | null;
  athlete_blue_id: number | null;
  forfeited_athlete_id: number | null;
  finished_at: string | null;
  area_id: number | null;
  tournament_id: number | null;
  tournament_status: string | null;
  correction_window_minutes: number | null;
  rounds_to_win: number;
  last_round_number: number;
  phase: string;
  red_inspected: number;
  blue_inspected: number;
};

export const ROUNDS_TO_WIN_IN_SQL = "coalesce(rounds_to_win, 2)";

const sideInNextMatch = (slot: number) => (slot % 2 === 0 ? "athlete_red_id" : "athlete_blue_id");

export const matchNotFound = () => new Problem(404, "Combate no encontrado");

export function findMatch(sql: SqlStorage, matchId: number) {
  const match = sql
    .exec<FoughtMatch>(
      `SELECT matches.id, bracket_id, slot, next_match_id, matches.status, winner_id, athlete_red_id, athlete_blue_id, forfeited_athlete_id, finished_at, matches.area_id, phase, red_inspected, blue_inspected,
        brackets.tournament_id, tournaments.status AS tournament_status, correction_window_minutes,
        ${ROUNDS_TO_WIN_IN_SQL} AS rounds_to_win,
        (SELECT coalesce(max(round_number), 0) FROM round_scores WHERE match_id = matches.id) AS last_round_number
      FROM matches
      JOIN brackets ON brackets.id = bracket_id
      LEFT JOIN tournaments ON tournaments.id = brackets.tournament_id
      LEFT JOIN categories ON categories.id = brackets.category_id
      WHERE matches.id = ?`,
      matchId,
    )
    .toArray()[0];
  if (!match) throw matchNotFound();
  return match;
}

export const winMethod = oneOf(["points", "withdrawal", "disqualification"]);

export const isResolvedOrHasRounds = ({ status, last_round_number }: { status: string; last_round_number: number }) => status !== "PENDING" || last_round_number > 0;

type Outcome = { status: string; forfeited_athlete_id: number | null };

export const wasWonAutomatically = ({ status, forfeited_athlete_id }: Outcome) => status === "WALKOVER" && forfeited_athlete_id === null;

type RoundPoints = { red_points: number; blue_points: number };

export const findRoundWinner = <Id>({ athlete_red_id, athlete_blue_id }: { athlete_red_id: Id; athlete_blue_id: Id }, { red_points, blue_points }: RoundPoints) =>
  red_points > blue_points ? athlete_red_id : athlete_blue_id;

export const saveRound = (sql: SqlStorage, matchId: number, round: RoundPoints & { round_number: number; round_winner_id: number }, recordedBy: string) =>
  sql
    .exec(
      `INSERT INTO round_scores (match_id, round_number, red_points, blue_points, round_winner_id, recorded_by) VALUES (?, ?, ?, ?, ?, ?)
      RETURNING id, match_id, round_number, red_points, blue_points, round_winner_id`,
      matchId,
      round.round_number,
      round.red_points,
      round.blue_points,
      round.round_winner_id,
      recordedBy,
    )
    .one();

export function hasRoundsToWin(sql: SqlStorage, match: { id: number; rounds_to_win: number }, athleteId: number | null) {
  const { won } = sql.exec<{ won: number }>("SELECT count(*) AS won FROM round_scores WHERE match_id = ? AND round_winner_id = ?", match.id, athleteId).one();
  return won >= match.rounds_to_win;
}

export function advanceWinner(sql: SqlStorage, { slot, next_match_id }: Place, winnerId: number) {
  if (next_match_id !== null) sql.exec(`UPDATE matches SET ${sideInNextMatch(slot)} = ? WHERE id = ?`, winnerId, next_match_id);
}

export function findMatchesReachedByWinner(sql: SqlStorage, { next_match_id }: Place): FoughtMatch[] {
  if (next_match_id === null) return [];
  const next = findMatch(sql, next_match_id);
  return wasWonAutomatically(next) ? [next, ...findMatchesReachedByWinner(sql, next)] : [next];
}

function replaceWinnerInNextMatch(sql: SqlStorage, place: Place, winnerId: number) {
  advanceWinner(sql, place, winnerId);
  const inspected = sideInNextMatch(place.slot) === "athlete_red_id" ? "red_inspected" : "blue_inspected";
  sql.exec(`UPDATE matches SET ${inspected} = 0, phase = CASE phase WHEN 'READY' THEN 'CALLED' ELSE phase END WHERE id = ?`, place.next_match_id);
}

export function replaceWinnerInReachedMatches(sql: SqlStorage, corrected: Place, reached: FoughtMatch[], winnerId: number) {
  let place = corrected;
  for (const match of reached) {
    replaceWinnerInNextMatch(sql, place, winnerId);
    if (wasWonAutomatically(match)) sql.exec("UPDATE matches SET winner_id = ? WHERE id = ?", winnerId, match.id);
    place = match;
  }
}

export function resolveAutomaticWins(sql: SqlStorage, bracketId: number) {
  const matches = sql
    .exec<BracketMatch>("SELECT id, round_number, slot, next_match_id, status, athlete_red_id, athlete_blue_id FROM matches WHERE bracket_id = ? ORDER BY round_number, slot", bracketId)
    .toArray();
  const originsByMatch = Map.groupBy(matches, ({ next_match_id }) => next_match_id);
  const matchById = new Map(matches.map((match) => [match.id, match]));

  for (const match of matches) {
    const isWaiting = originsByMatch.get(match.id)?.some(({ status }) => status === "PENDING");
    if (match.round_number === 1 || match.status !== "PENDING" || isWaiting) continue;
    if (match.athlete_red_id !== null && match.athlete_blue_id !== null) continue;
    const winnerId = match.athlete_red_id ?? match.athlete_blue_id;
    match.status = winnerId === null ? "NO_CONTEST" : "WALKOVER";
    sql.exec("UPDATE matches SET status = ?, winner_id = ? WHERE id = ?", match.status, winnerId, match.id);
    if (winnerId === null || match.next_match_id === null) continue;
    advanceWinner(sql, match, winnerId);
    matchById.get(match.next_match_id)![sideInNextMatch(match.slot)] = winnerId;
  }
}

type MatchInBracket = { id: number; bracket_id: number };
type Result = {
  status: "FINISHED" | "WALKOVER";
  winnerId: number;
  winMethod: string;
  forfeitedAthleteId: number | null;
  recordedBy: string | null;
};

type Forfeit = { winnerId: number; winMethod: string; forfeitedAthleteId: number; recordedBy: string };

export const resultByPoints = (winnerId: number): Result => ({ status: "FINISHED", winnerId, winMethod: "POINTS", forfeitedAthleteId: null, recordedBy: null });

export const resultByForfeit = (forfeit: Forfeit, roundCount: number): Result => ({ ...forfeit, status: roundCount > 0 ? "FINISHED" : "WALKOVER" });

export const saveResult = (sql: SqlStorage, matchId: number, { status, winnerId, winMethod, forfeitedAthleteId, recordedBy }: Result, finishedAt: string) =>
  sql
    .exec<Place>(
      `UPDATE matches SET status = ?, winner_id = ?, win_method = ?, forfeited_athlete_id = ?, result_recorded_by = ?, finished_at = ?
      WHERE id = ? RETURNING slot, next_match_id`,
      status,
      winnerId,
      winMethod,
      forfeitedAthleteId,
      recordedBy,
      finishedAt,
      matchId,
    )
    .one();

function finishMatch(sql: SqlStorage, match: MatchInBracket, result: Result) {
  const place = saveResult(sql, match.id, result, storedNow());
  advanceWinner(sql, place, result.winnerId);
  resolveAutomaticWins(sql, match.bracket_id);
}

export const finishByPoints = (sql: SqlStorage, match: MatchInBracket, winnerId: number) => finishMatch(sql, match, resultByPoints(winnerId));

export const finishByForfeit = (sql: SqlStorage, match: MatchInBracket & { last_round_number: number }, forfeit: Forfeit) =>
  finishMatch(sql, match, resultByForfeit(forfeit, match.last_round_number));

export function reopenMatch(sql: SqlStorage, { id, slot, next_match_id }: Place & { id: number }) {
  sql.exec(
    `UPDATE matches SET status = 'PENDING', winner_id = NULL, win_method = NULL, forfeited_athlete_id = NULL, result_recorded_by = NULL, finished_at = NULL
    WHERE id = ?`,
    id,
  );
  if (next_match_id !== null)
    sql.exec(`UPDATE matches SET ${sideInNextMatch(slot)} = NULL, phase = 'PENDING', red_inspected = 0, blue_inspected = 0 WHERE id = ?`, next_match_id);
}
