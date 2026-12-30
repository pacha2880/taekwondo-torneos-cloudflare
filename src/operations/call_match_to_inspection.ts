import { requireRole } from "../access";
import type { Operation } from "../api";
import { requirePendingWithoutRounds, saveCall } from "../match_calls";
import { findMatch } from "../match_progress";
import { showMatches } from "../match_view";
import { Problem } from "../problems";
import { integer, validate } from "../validation";

export const call_match_to_inspection: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  await requireRole(call, "CONTROL_TABLE");
  const { match_id } = validate(http, { match_id: integer() });

  const called = liveBoards.saveMatch(match_id, () => {
    const match = findMatch(sql, match_id);
    if (match.tournament_status !== "IN_PROGRESS") throw new Problem(409, "Solo se puede llamar un combate con el torneo en curso");
    requirePendingWithoutRounds(match, "llamar");
    if (match.athlete_red_id === null || match.athlete_blue_id === null) throw new Problem(409, "El combate todavía no tiene ambos atletas definidos: no se puede llamar");
    if (match.phase !== "PENDING") throw new Problem(409, "El combate ya fue llamado");

    saveCall(sql, match_id, { phase: "CALLED", red_inspected: 0, blue_inspected: 0 });
    return showMatches(sql, "id", match_id)[0];
  });
  return http.json(called);
};
