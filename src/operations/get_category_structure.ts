import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { readStructure, showStructure } from "../category_structure";
import { findVisibleTournament } from "../tournament";
import { integer, validate } from "../validation";

export const get_category_structure: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { tournament_id } = validate(http, { tournament_id: integer() });
  findVisibleTournament(sql, tournament_id, requester);
  return http.json(showStructure(readStructure(sql, tournament_id)));
};
