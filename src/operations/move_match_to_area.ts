import { requireRole } from "../access";
import type { Operation } from "../api";
import { moveToEndOfQueue, renumberQueue, requireQueueThatChanges } from "../area_queues";
import { requireAreaOfTournament } from "../areas";
import { findMatch } from "../match_progress";
import { showMatches } from "../match_view";
import { Problem } from "../problems";
import { integer, readBody, validate } from "../validation";

export const move_match_to_area: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { match_id, area_id } = validate(http, { match_id: integer() }, { sent, fields: { area_id: integer(1) } });

  const moved = storage.transactionSync(() => {
    const match = findMatch(sql, match_id);
    requireQueueThatChanges(match.tournament_status);
    requireAreaOfTournament(sql, area_id, match.tournament_id);
    if (match.area_id === null || match.status !== "PENDING" || match.last_round_number > 0)
      throw new Problem(409, "Solo se puede mover un combate pendiente de la cola, sin rounds cargados");

    moveToEndOfQueue(sql, area_id, [match_id]);
    renumberQueue(sql, match.area_id);
    return showMatches(sql, "id", match_id)[0];
  });
  return http.json(moved);
};
