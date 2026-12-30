import { requireRole } from "../access";
import type { Operation } from "../api";
import { renumberQueue } from "../area_queues";
import { findExhibition, requireTournamentThatExhibits } from "../exhibitions";
import { Problem } from "../problems";
import { integer, validate } from "../validation";

type MatchToDelete = { area_id: number | null; has_rounds: number };

const findMatches = (sql: SqlStorage, bracketId: number) =>
  sql.exec<MatchToDelete>("SELECT area_id, EXISTS (SELECT 1 FROM round_scores WHERE match_id = matches.id) AS has_rounds FROM matches WHERE bracket_id = ?", bracketId).toArray();

function deleteBracket(sql: SqlStorage, bracketId: number) {
  sql.exec("DELETE FROM match_corrections WHERE match_id IN (SELECT id FROM matches WHERE bracket_id = ?)", bracketId);
  sql.exec("UPDATE matches SET next_match_id = NULL WHERE bracket_id = ?", bracketId);
  sql.exec("DELETE FROM matches WHERE bracket_id = ?", bracketId);
  sql.exec("DELETE FROM brackets WHERE id = ?", bracketId);
}

export const delete_exhibition_bracket: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const requester = await requireRole(call, "ADMIN");
  const { bracket_id } = validate(http, { bracket_id: integer() });

  storage.transactionSync(() => {
    requireTournamentThatExhibits(findExhibition(sql, bracket_id, requester).status);
    const matches = findMatches(sql, bracket_id);
    if (matches.some(({ has_rounds }) => has_rounds === 1)) throw new Problem(409, "La llave ya tiene rounds cargados: no se puede borrar");

    deleteBracket(sql, bracket_id);
    for (const areaId of new Set(matches.map(({ area_id }) => area_id))) if (areaId !== null) renumberQueue(sql, areaId);
  });
  return http.body(null, 204);
};
