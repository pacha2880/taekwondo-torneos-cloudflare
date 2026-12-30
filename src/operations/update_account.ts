import { requireRole } from "../access";
import { saveWhetherActive } from "../accounts";
import type { Operation } from "../api";
import { integer, readBody, validate, yesOrNo } from "../validation";

export const update_account: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { account_id, is_active } = validate(http, { account_id: integer() }, { sent, rejectsOthers: true, fields: { is_active: yesOrNo } });
  return http.json(liveBoards.saveWhatIsNotShown(() => saveWhetherActive(storage.sql, account_id, is_active)));
};
