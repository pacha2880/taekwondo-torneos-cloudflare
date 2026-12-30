import { requireAccount, showAccount } from "../accounts";
import type { Operation } from "../api";

export const read_my_account: Operation = async (call) => call.http.json(showAccount(await requireAccount(call)));
