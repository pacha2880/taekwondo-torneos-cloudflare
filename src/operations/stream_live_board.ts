import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { findVisibleBoard } from "../live_access";
import { integer, validate } from "../validation";

const HEADERS = { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", "X-Accel-Buffering": "no" };

export const stream_live_board: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, liveBoards, liveStreams } = call;
  const { tournament_id } = validate(http, { tournament_id: integer() });
  return http.body(liveStreams.open(findVisibleBoard(liveBoards, tournament_id, requester)), 200, HEADERS);
};
