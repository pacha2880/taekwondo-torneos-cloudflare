import { requireAccount } from "../accounts";
import type { Operation } from "../api";
import { showRegistrations } from "../registrations";
import { integer, optional, validate } from "../validation";

const FILTERS = { tournament_id: optional(integer(), undefined) };

export const list_my_registrations: Operation = async (call) => {
  const { id } = await requireAccount(call);
  const { http, storage } = call;
  const { tournament_id } = validate(http, {}, undefined, FILTERS);
  const registrations = showRegistrations(storage.sql, { account_id: id });
  return http.json(tournament_id === undefined ? registrations : registrations.filter(({ category }) => category.tournament_id === tournament_id));
};
