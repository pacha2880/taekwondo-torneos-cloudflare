import { requireRole } from "../access";
import type { Operation } from "../api";
import { addBracketToQueue } from "../area_queues";
import { requireAreaOfTournament } from "../areas";
import { showBracket } from "../bracket_view";
import { saveBracket } from "../brackets";
import { competingClubInSql } from "../competing_club";
import { drawFirstRound, type Entrant } from "../draw";
import { nextExhibitionName, requireCandidates, requireTournamentThatExhibits } from "../exhibitions";
import { findTournament } from "../tournament";
import { integer, list, optionalOrNull, readBody, text, validate, withoutRepeating } from "../validation";

const FIELDS = {
  athlete_ids: withoutRepeating(list(integer(1), { minimum: 2 }), "Un atleta no puede repetirse en la llave"),
  name: optionalOrNull(text({ minimum: 1, maximum: 60, trimmed: true })),
  area_id: optionalOrNull(integer(1)),
};

const findEntrants = (sql: SqlStorage, tournamentId: number, athleteIds: number[]) =>
  sql.exec<Entrant>(`SELECT value AS athlete_id, ${competingClubInSql("value", "?")} AS club_id, 0 AS is_disqualified FROM json_each(?)`, tournamentId, JSON.stringify(athleteIds)).toArray();

export const create_exhibition_bracket: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { tournament_id, athlete_ids, name, area_id } = validate(http, { tournament_id: integer() }, { sent, fields: FIELDS });

  const created = storage.transactionSync(() => {
    requireTournamentThatExhibits(findTournament(sql, tournament_id).status);
    requireCandidates(sql, tournament_id, athlete_ids);
    if (area_id != null) requireAreaOfTournament(sql, area_id, tournament_id);
    const exhibition = { tournament_id, category_id: null, name: name ?? nextExhibitionName(sql, tournament_id) };
    const bracket = saveBracket(sql, exhibition, drawFirstRound(findEntrants(sql, tournament_id, athlete_ids)));
    addBracketToQueue(sql, bracket.id, tournament_id, area_id ?? null);
    return showBracket(sql, bracket);
  });
  return http.json(created, 201);
};
