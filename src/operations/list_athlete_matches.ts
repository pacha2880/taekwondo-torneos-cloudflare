import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { findAthlete } from "../athletes";
import { findVisibleBoard } from "../live_access";
import { showMatchesOf } from "../live_boards";
import { integer, validate } from "../validation";

export const list_athlete_matches: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage, liveBoards } = call;
  const { tournament_id, athlete_id } = validate(http, { tournament_id: integer(), athlete_id: integer() });
  const board = findVisibleBoard(liveBoards, tournament_id, requester);
  const { id } = findAthlete(storage.sql, athlete_id);
  return http.json(showMatchesOf(board, ({ match }) => match.athlete_red_id === id || match.athlete_blue_id === id));
};
