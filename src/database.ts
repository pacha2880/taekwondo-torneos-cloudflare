import { DurableObject } from "cloudflare:workers";
import { createApi } from "./api";
import SCHEMA from "./schema.sql";

export class Database extends DurableObject<Env> {
  #api = createApi(this.ctx.storage, this.env);

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const { sql } = ctx.storage;
    const alreadyCreated = sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'tournaments'").toArray().length > 0;
    if (!alreadyCreated) ctx.storage.transactionSync(() => sql.exec(SCHEMA));
  }

  fetch(request: Request) {
    return this.#api.fetch(request);
  }
}
