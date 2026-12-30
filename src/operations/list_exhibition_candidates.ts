import { requireRole } from "../access";
import type { Operation } from "../api";
import { findCandidates } from "../exhibitions";
import { requireStarted } from "../published_results";
import { findTournament } from "../tournament";
import { integer, validate } from "../validation";

export const list_exhibition_candidates: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { tournament_id } = validate(http, { tournament_id: integer() });
  requireStarted(findTournament(sql, tournament_id).status);
  return http.json(findCandidates(sql, tournament_id));
};
