import { requireRole } from "../access";
import type { Operation } from "../api";
import { showOutbox } from "../outbox";
import { findTournament } from "../tournament";
import { integer, validate } from "../validation";

export const list_outbox: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { tournament_id } = validate(http, { tournament_id: integer() });
  findTournament(sql, tournament_id);
  return http.json(showOutbox(sql, tournament_id));
};
