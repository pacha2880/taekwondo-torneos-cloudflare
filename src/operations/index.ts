import type { Operation } from "../api";
import { health_check } from "./health_check";

export const operations: Record<string, Operation | undefined> = {
  health_check,
};
