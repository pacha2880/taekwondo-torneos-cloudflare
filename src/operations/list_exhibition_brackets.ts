import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { showBrackets } from "../bracket_view";
import { findExhibitionsOfTournament } from "../exhibitions";
import { findVisibleTournament } from "../tournament";
import { integer, validate } from "../validation";

export const list_exhibition_brackets: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { tournament_id } = validate(http, { tournament_id: integer() });
  findVisibleTournament(sql, tournament_id, requester);
  return http.json(showBrackets(sql, findExhibitionsOfTournament(sql, tournament_id)));
};
