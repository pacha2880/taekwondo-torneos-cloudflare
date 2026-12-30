import { canSeeTournament, type Requester } from "./access";
import type { LiveBoards } from "./live_boards";
import { tournamentNotFound } from "./tournament";

export function findVisibleBoard(liveBoards: LiveBoards, tournamentId: number, requester: Requester | null) {
  const board = liveBoards.find(tournamentId);
  if (!canSeeTournament(board.tournament.status, requester)) throw tournamentNotFound();
  return board;
}
