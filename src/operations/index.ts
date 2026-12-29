import type { Operation } from "../api";
import { get_bracket } from "./get_bracket";
import { health_check } from "./health_check";

export const operations: Record<string, Operation | undefined> = {
  get_bracket,
  health_check,
};
