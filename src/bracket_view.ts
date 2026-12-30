import { showMatches, showMatchesWithPlace } from "./match_view";
import { shownTimeWithoutZone } from "./stored_values";

export type StoredBracket = { id: number; category_id: number | null; tournament_id: number; name: string | null; size: number; generated_at: string };

export const BRACKET_COLUMNS = "brackets.id, category_id, tournament_id, brackets.name, size, generated_at";

type ShownMatches = ReturnType<typeof showMatches>;

const withMatches = ({ id, category_id, tournament_id, name, size, generated_at }: StoredBracket, matches: ShownMatches) => ({
  id,
  category_id,
  tournament_id,
  name,
  size,
  generated_at: shownTimeWithoutZone(generated_at),
  matches,
});

export const showBracket = (sql: SqlStorage, bracket: StoredBracket) => withMatches(bracket, showMatches(sql, "bracket_id", bracket.id));

export function showBrackets(sql: SqlStorage, brackets: StoredBracket[]) {
  const matches = showMatchesWithPlace(sql, "bracket_id", brackets.map(({ id }) => id));
  const matchesByBracket = Map.groupBy(matches, ({ place }) => place.bracket_id);
  return brackets.map((bracket) => withMatches(bracket, (matchesByBracket.get(bracket.id) ?? []).map(({ match }) => match)));
}
