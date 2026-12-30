import { createHash } from "node:crypto";
import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { findVisibleBoard } from "../live_access";
import { showBoard } from "../live_boards";
import { integer, validate } from "../validation";

const markOf = (text: string) => `"${createHash("sha256").update(text).digest("hex")}"`;

export const get_live_board: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, liveBoards } = call;
  const { tournament_id } = validate(http, { tournament_id: integer() });
  const body = JSON.stringify(showBoard(findVisibleBoard(liveBoards, tournament_id, requester)));
  const headers = { ETag: markOf(body), "Cache-Control": "no-cache" };
  if (http.req.header("If-None-Match")?.includes(headers.ETag)) return http.body(null, 304, headers);
  return http.body(body, 200, { ...headers, "Content-Type": "application/json" });
};
