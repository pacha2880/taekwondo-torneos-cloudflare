import type { Operation } from "../api";
import { create_round_score } from "./create_round_score";
import { get_bracket } from "./get_bracket";
import { health_check } from "./health_check";

export const operations: Record<string, Operation | undefined> = {
  create_round_score,
  get_bracket,
  health_check,
};
