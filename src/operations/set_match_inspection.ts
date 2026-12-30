import { requireRole } from "../access";
import type { Operation } from "../api";
import { requirePendingWithoutRounds, saveCall } from "../match_calls";
import { findMatch } from "../match_progress";
import { showMatches } from "../match_view";
import { Problem } from "../problems";
import { integer, readBody, unchangedIfNull, validate, yesOrNo } from "../validation";

const FIELDS = { red_inspected: unchangedIfNull(yesOrNo), blue_inspected: unchangedIfNull(yesOrNo) };

export const set_match_inspection: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "INSPECTOR");
  const { match_id, ...marks } = validate(http, { match_id: integer() }, { sent, fields: FIELDS });

  const inspected = liveBoards.saveMatch(match_id, () => {
    const match = findMatch(sql, match_id);
    if (match.tournament_status !== "IN_PROGRESS") throw new Problem(409, "Solo se puede marcar la inspección con el torneo en curso");
    requirePendingWithoutRounds(match, "marcar la inspección");
    if (match.phase === "PENDING") throw new Problem(409, "El combate no fue llamado: no se puede marcar la inspección");

    const red_inspected = Number(marks.red_inspected ?? match.red_inspected);
    const blue_inspected = Number(marks.blue_inspected ?? match.blue_inspected);
    saveCall(sql, match_id, { phase: red_inspected && blue_inspected ? "READY" : "CALLED", red_inspected, blue_inspected });
    return showMatches(sql, "id", match_id)[0];
  });
  return http.json(inspected);
};
