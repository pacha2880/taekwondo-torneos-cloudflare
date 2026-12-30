import { requireRole } from "../access";
import type { Operation } from "../api";
import { showRegistrations } from "../registrations";
import { integer, optional, validate } from "../validation";

const FILTERS = { category_id: optional(integer(), undefined), tournament_id: optional(integer(), undefined) };

export const list_registrations: Operation = async (call) => {
  const { http, storage } = call;
  await requireRole(call, "WEIGH_IN");
  return http.json(showRegistrations(storage.sql, validate(http, {}, undefined, FILTERS)));
};
