import { requireRole } from "../access";
import type { Operation } from "../api";
import { reorderQueue, requireQueueThatChanges } from "../area_queues";
import { findArea } from "../areas";
import { showQueue } from "../queue_view";
import { integer, list, readBody, validate, withoutRepeating } from "../validation";

const FIELDS = { match_ids: withoutRepeating(list(integer(1), { maximum: 1000 }), "Un combate no puede repetirse en la cola") };

export const reorder_area_queue: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { area_id, match_ids } = validate(http, { area_id: integer() }, { sent, fields: FIELDS });

  const queue = storage.transactionSync(() => {
    const area = findArea(sql, area_id);
    requireQueueThatChanges(area.status);
    reorderQueue(sql, area_id, match_ids);
    return showQueue(sql, area);
  });
  return http.json(queue);
};
