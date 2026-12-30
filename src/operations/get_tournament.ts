import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { findVisibleTournament, showTournament } from "../tournament";
import { integer, validate } from "../validation";

export const get_tournament: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { tournament_id } = validate(http, { tournament_id: integer() });
  return http.json(showTournament(findVisibleTournament(storage.sql, tournament_id, requester)));
};
