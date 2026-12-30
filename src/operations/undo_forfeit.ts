import { requireRole } from "../access";
import type { Operation } from "../api";
import { findMatch, hasRoundsToWin, reopenMatch } from "../match_progress";
import { showMatches } from "../match_view";
import { Problem } from "../problems";
import { integer, validate } from "../validation";

export const undo_forfeit: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  await requireRole(call, "CONTROL_TABLE");
  const { match_id } = validate(http, { match_id: integer() });

  const reopened = liveBoards.saveMatch(match_id, () => {
    const match = findMatch(sql, match_id);
    if (match.tournament_status !== "IN_PROGRESS") throw new Problem(409, "Solo se puede deshacer un retiro con el torneo en curso");
    if (match.forfeited_athlete_id === null) throw new Problem(409, "Este combate no tiene un retiro para deshacer");
    if ([match.athlete_red_id, match.athlete_blue_id].some((athleteId) => hasRoundsToWin(sql, match, athleteId)))
      throw new Problem(409, "Los rounds cargados ya le dan la victoria por puntos a un lado: no hay un retiro para deshacer");
    const nextMatch = match.next_match_id === null ? null : findMatch(sql, match.next_match_id);
    if (nextMatch && (nextMatch.status !== "PENDING" || nextMatch.last_round_number > 0))
      throw new Problem(409, "El ganador ya avanzó y su siguiente combate ya se resolvió o tiene rounds: no se puede deshacer el retiro");

    reopenMatch(sql, match);
    return showMatches(sql, "id", match_id)[0];
  });
  return http.json(reopened);
};
