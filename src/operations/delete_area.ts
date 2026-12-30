import { requireRole } from "../access";
import type { Operation } from "../api";
import { emptyQueue } from "../area_queues";
import { findArea } from "../areas";
import { Problem } from "../problems";
import { integer, validate } from "../validation";

function requireDeletable(sql: SqlStorage, areaId: number, tournamentId: number) {
  if (!sql.exec("SELECT id FROM areas WHERE tournament_id = ? AND id <> ?", tournamentId, areaId).toArray().length) throw new Problem(409, "No se puede borrar la única área del torneo");
  const inCombat = sql.exec("SELECT id FROM matches WHERE area_id = ? AND status = 'PENDING' AND EXISTS (SELECT 1 FROM round_scores WHERE match_id = matches.id)", areaId).toArray();
  if (inCombat.length) throw new Problem(409, "El área tiene un combate en curso: no se puede borrar");
}

export const delete_area: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { area_id } = validate(http, { area_id: integer() });

  storage.transactionSync(() => {
    const { tournament_id } = findArea(sql, area_id);
    requireDeletable(sql, area_id, tournament_id);
    sql.exec("UPDATE categories SET area_id = NULL WHERE tournament_id = ? AND area_id = ?", tournament_id, area_id);
    emptyQueue(sql, area_id, tournament_id);
    sql.exec("DELETE FROM areas WHERE id = ?", area_id);
  });
  return http.body(null, 204);
};
