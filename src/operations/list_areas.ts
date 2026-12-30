import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { showAreasOfTournament } from "../areas";
import { findVisibleTournament } from "../tournament";
import { integer, validate } from "../validation";

export const list_areas: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { tournament_id } = validate(http, { tournament_id: integer() });
  findVisibleTournament(sql, tournament_id, requester);
  return http.json(showAreasOfTournament(sql, tournament_id));
};
