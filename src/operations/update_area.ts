import { requireRole } from "../access";
import type { Operation } from "../api";
import { AREA_FIELDS, findArea, requireFreeAreaName } from "../areas";
import { integer, optionalOrNull, readBody, requireFilled, validate } from "../validation";

const FIELDS = { name: optionalOrNull(AREA_FIELDS.name), color: optionalOrNull(AREA_FIELDS.color) };

export const update_area: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { area_id, ...changes } = validate(http, { area_id: integer() }, { sent, fields: FIELDS });

  const updated = storage.transactionSync(() => {
    const { status, ...saved } = findArea(sql, area_id);
    requireFilled(changes);
    const area = { ...saved, name: changes.name ?? saved.name, color: changes.color ?? saved.color };
    if (area.name !== saved.name) requireFreeAreaName(sql, area.tournament_id, area.name, area_id);
    sql.exec("UPDATE areas SET name = ?, color = ? WHERE id = ?", area.name, area.color, area_id);
    return area;
  });
  return http.json(updated);
};
