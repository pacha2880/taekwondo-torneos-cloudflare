import type { Operation } from "../api";
import { create_round_score } from "./create_round_score";
import { forfeit_match } from "./forfeit_match";
import { get_bracket } from "./get_bracket";
import { health_check } from "./health_check";
import { list_tournament_podiums } from "./list_tournament_podiums";
import { undo_forfeit } from "./undo_forfeit";

export const operations: Record<string, Operation | undefined> = {
  create_round_score,
  forfeit_match,
  get_bracket,
  health_check,
  list_tournament_podiums,
  undo_forfeit,
};
