import { requireRole } from "../access";
import type { Operation } from "../api";
import { findMatch } from "../match_progress";
import { shownTime } from "../stored_values";
import { integer, validate } from "../validation";

type Correction = { id: number; match_id: number; corrected_by: string; corrected_at: string; previous: string };

export const list_match_corrections: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { match_id } = validate(http, { match_id: integer() });
  findMatch(sql, match_id);
  const corrections = sql
    .exec<Correction>("SELECT id, match_id, corrected_by, corrected_at, previous FROM match_corrections WHERE match_id = ? ORDER BY corrected_at, id", match_id)
    .toArray();
  return http.json(corrections.map((correction) => ({ ...correction, corrected_at: shownTime(correction.corrected_at), previous: JSON.parse(correction.previous) })));
};
