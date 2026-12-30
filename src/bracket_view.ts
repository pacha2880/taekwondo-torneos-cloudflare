import { showMatches } from "./match_view";
import { shownTimeWithoutZone } from "./stored_values";

export type StoredBracket = { id: number; category_id: number | null; tournament_id: number; name: string | null; size: number; generated_at: string };

export const BRACKET_COLUMNS = "brackets.id, category_id, tournament_id, brackets.name, size, generated_at";

export const showBracket = (sql: SqlStorage, { id, category_id, tournament_id, name, size, generated_at }: StoredBracket) => ({
  id,
  category_id,
  tournament_id,
  name,
  size,
  generated_at: shownTimeWithoutZone(generated_at),
  matches: showMatches(sql, "bracket_id", id),
});
