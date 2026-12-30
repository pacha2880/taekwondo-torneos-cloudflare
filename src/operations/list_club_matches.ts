import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { findClub } from "../clubs";
import { findVisibleBoard } from "../live_access";
import { showMatchesOf } from "../live_boards";
import { integer, validate } from "../validation";

export const list_club_matches: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage, liveBoards } = call;
  const { tournament_id, club_id } = validate(http, { tournament_id: integer(), club_id: integer() });
  const board = findVisibleBoard(liveBoards, tournament_id, requester);
  const { id } = findClub(storage.sql, club_id);
  return http.json(showMatchesOf(board, ({ place }) => place.red_club_id === id || place.blue_club_id === id));
};
