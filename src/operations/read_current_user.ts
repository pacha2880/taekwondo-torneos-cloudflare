import { requireRequester } from "../access";
import type { Operation } from "../api";
import { shownRoles } from "../stored_values";

export const read_current_user: Operation = async (call) => {
  const { username, roles } = await requireRequester(call);
  return call.http.json({ username, roles: shownRoles(roles) });
};
