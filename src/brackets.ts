import { BRACKET_COLUMNS, type StoredBracket } from "./bracket_view";
import type { FirstRoundMatch } from "./draw";
import { advanceWinner, resolveAutomaticWins } from "./match_progress";
import { storedNow } from "./stored_values";

function matchesOfLaterRounds(firstRoundLength: number) {
  const matches: { round_number: number; slot: number }[] = [];
  for (let round_number = 2, length = firstRoundLength / 2; length >= 1; round_number++, length /= 2)
    for (let slot = 0; slot < length; slot++) matches.push({ round_number, slot });
  return matches;
}

export function saveBracket(sql: SqlStorage, { tournament_id, category_id, name }: Pick<StoredBracket, "tournament_id" | "category_id" | "name">, firstRound: FirstRoundMatch[]) {
  const bracket = sql
    .exec<StoredBracket>(
      `INSERT INTO brackets (category_id, tournament_id, name, size, generated_at) VALUES (?, ?, ?, ?, ?) RETURNING ${BRACKET_COLUMNS}`,
      category_id,
      tournament_id,
      name,
      firstRound.length * 2,
      storedNow(),
    )
    .one();
  const matches = [...firstRound.map((match, slot) => ({ round_number: 1, slot, ...match })), ...matchesOfLaterRounds(firstRound.length).map((match) => ({ ...match, status: "PENDING" }))];
  sql.exec(
    `INSERT INTO matches (bracket_id, round_number, slot, athlete_red_id, athlete_blue_id, status, winner_id)
    SELECT ?, value ->> 'round_number', value ->> 'slot', value ->> 'athlete_red_id', value ->> 'athlete_blue_id', value ->> 'status', value ->> 'winner_id'
    FROM json_each(?) ORDER BY key`,
    bracket.id,
    JSON.stringify(matches),
  );
  const linked = sql
    .exec<{ slot: number; next_match_id: number | null; winner_id: number | null }>(
      `UPDATE matches SET next_match_id = (
        SELECT next.id FROM matches AS next
        WHERE next.bracket_id = matches.bracket_id AND next.round_number = matches.round_number + 1 AND next.slot = matches.slot / 2
      )
      WHERE bracket_id = ? RETURNING slot, next_match_id, winner_id`,
      bracket.id,
    )
    .toArray();
  for (const match of linked) if (match.winner_id !== null) advanceWinner(sql, match, match.winner_id);
  resolveAutomaticWins(sql, bracket.id);
  return bracket;
}
