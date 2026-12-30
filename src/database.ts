import { DurableObject } from "cloudflare:workers";
import { createApi } from "./api";
import CALCULATED_RESULTS from "./calculated_results.sql";
import { ClosingEmails } from "./closing_emails";
import { scheduleIfForgotten } from "./closing_rounds";
import { LiveBoards } from "./live_boards";
import { LiveStreams } from "./live_streams";
import SCHEMA from "./schema.sql";

export class Database extends DurableObject<Env> {
  #liveBoards = new LiveBoards(this.ctx.storage);
  #liveStreams = new LiveStreams(this.#liveBoards);
  #closingEmails = new ClosingEmails(this.ctx.storage, this.env, this.#liveBoards, this.#liveStreams);
  #api = createApi(this.ctx.storage, this.env, (work) => this.ctx.waitUntil(work), this.#liveBoards, this.#liveStreams);

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    createMissingTables(ctx.storage);
    ctx.blockConcurrencyWhile(() => scheduleIfForgotten(ctx.storage));
  }

  fetch(request: Request) {
    return this.#api.fetch(request);
  }

  alarm() {
    return this.#closingEmails.runRound();
  }
}

function createMissingTables(storage: DurableObjectStorage) {
  const { sql } = storage;
  const isCreated = (table: string) => sql.exec("SELECT 1 FROM sqlite_master WHERE name = ?", table).toArray().length > 0;
  if (isCreated("calculated_results")) return;
  storage.transactionSync(() => {
    if (!isCreated("tournaments")) sql.exec(SCHEMA);
    sql.exec(CALCULATED_RESULTS);
  });
}
