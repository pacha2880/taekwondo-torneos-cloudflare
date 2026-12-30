import { requireRole } from "../access";
import type { Operation } from "../api";
import { AREA_FIELDS, requireFreeAreaName } from "../areas";
import { findTournament } from "../tournament";
import { integer, readBody, validate } from "../validation";

export const create_area: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { tournament_id, name, color } = validate(http, { tournament_id: integer() }, { sent, fields: AREA_FIELDS });

  const created = storage.transactionSync(() => {
    findTournament(sql, tournament_id);
    requireFreeAreaName(sql, tournament_id, name);
    return sql.exec("INSERT INTO areas (tournament_id, name, color) VALUES (?, ?, ?) RETURNING id, tournament_id, name, color", tournament_id, name, color).one();
  });
  return http.json(created, 201);
};
