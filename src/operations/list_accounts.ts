import { requireRole } from "../access";
import { ACCOUNT_COLUMNS, showAccount, type StoredAccount } from "../accounts";
import type { Operation } from "../api";
import { compareByLetterCode } from "../text_order";
import { SEARCH_FILTERS, textFinder, withoutCaseOrAccents } from "../text_search";
import { validate } from "../validation";

const byEmailAndId = (one: StoredAccount, other: StoredAccount) => compareByLetterCode(withoutCaseOrAccents(one.email), withoutCaseOrAccents(other.email)) || one.id - other.id;

export const list_accounts: Operation = async (call) => {
  const { http, storage } = call;
  await requireRole(call, "ADMIN");
  const isFoundIn = textFinder(validate(http, {}, undefined, SEARCH_FILTERS).q);

  const accounts = storage.sql
    .exec<StoredAccount>(`SELECT ${ACCOUNT_COLUMNS} FROM accounts`)
    .toArray()
    .filter(({ email, name }) => isFoundIn([email, name]))
    .sort(byEmailAndId);
  return http.json(accounts.map(showAccount));
};
