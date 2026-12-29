import { storedNow } from "./stored_values";

type Place = { slot: number; next_match_id: number | null };
type BracketMatch = Place & {
  id: number;
  round_number: number;
  status: string;
  athlete_red_id: number | null;
  athlete_blue_id: number | null;
};

const sideInNextMatch = (slot: number) => (slot % 2 === 0 ? "athlete_red_id" : "athlete_blue_id");

export function advanceWinner(sql: SqlStorage, { slot, next_match_id }: Place, winnerId: number) {
  if (next_match_id !== null) sql.exec(`UPDATE matches SET ${sideInNextMatch(slot)} = ? WHERE id = ?`, winnerId, next_match_id);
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

export function finishByPoints(sql: SqlStorage, match: { id: number; bracket_id: number }, winnerId: number) {
  const place = sql
    .exec<Place>("UPDATE matches SET status = 'FINISHED', winner_id = ?, win_method = 'POINTS', finished_at = ? WHERE id = ? RETURNING slot, next_match_id", winnerId, storedNow(), match.id)
    .one();
  advanceWinner(sql, place, winnerId);
  resolveAutomaticWins(sql, match.bracket_id);
}
