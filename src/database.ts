import { DurableObject } from "cloudflare:workers";
import { createApi } from "./api";
import CALCULATED_RESULTS from "./calculated_results.sql";
import SCHEMA from "./schema.sql";

export class Database extends DurableObject<Env> {
  #api = createApi(this.ctx.storage, this.env, (work) => this.ctx.waitUntil(work));

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const { sql } = ctx.storage;
    const isCreated = (table: string) => sql.exec("SELECT 1 FROM sqlite_master WHERE name = ?", table).toArray().length > 0;
    if (isCreated("calculated_results")) return;
    ctx.storage.transactionSync(() => {
      if (!isCreated("tournaments")) sql.exec(SCHEMA);
      sql.exec(CALCULATED_RESULTS);
    });
  }

  fetch(request: Request) {
    return this.#api.fetch(request);
  }
}
