import { requireRole } from "../access";
import type { Operation } from "../api";
import { showAwards } from "../awards";
import { requireStarted } from "../published_results";
import { findTournament } from "../tournament";
import { integer, validate } from "../validation";

export const list_awards: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "AWARDS");
  const { tournament_id } = validate(http, { tournament_id: integer() });
  requireStarted(findTournament(sql, tournament_id).status);
  return http.json(showAwards(sql, "tournament_id", tournament_id));
};
