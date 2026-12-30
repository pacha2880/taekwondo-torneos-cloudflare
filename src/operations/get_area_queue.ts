import { canSeeTournament, identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { areaNotFound, findArea } from "../areas";
import { showQueue } from "../queue_view";
import { integer, validate } from "../validation";

export const get_area_queue: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { area_id } = validate(http, { area_id: integer() });
  const area = findArea(sql, area_id);
  if (!canSeeTournament(area.status, requester)) throw areaNotFound();
  return http.json(showQueue(sql, area));
};
