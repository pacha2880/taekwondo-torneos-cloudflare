import { DurableObject } from "cloudflare:workers";
import { createApi } from "./api";
import CALCULATED_RESULTS from "./calculated_results.sql";
import { ClosingEmails } from "./closing_emails";
import { scheduleIfForgotten } from "./closing_rounds";
import { canResetData, countStoredRows } from "./data_reset";
import { LiveBoards } from "./live_boards";
import { LiveStreams } from "./live_streams";
import SCHEMA from "./schema.sql";
import { ADMINISTRATOR, openSession } from "./session";

export class Database extends DurableObject<Env> {
  #services = this.#createServices();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    createMissingTables(ctx.storage);
    ctx.blockConcurrencyWhile(() => scheduleIfForgotten(ctx.storage));
  }

  fetch(request: Request) {
    if (canResetData(request, this.env)) {
      if (request.method === "GET") return Response.json(countStoredRows(this.ctx.storage.sql));
      if (request.method === "POST") return this.#resetData();
    }
    return this.#services.api.fetch(request);
  }

  alarm() {
    return this.#services.closingEmails.runRound();
  }

  #createServices() {
    const { storage } = this.ctx;
    const liveBoards = new LiveBoards(storage);
    const liveStreams = new LiveStreams(liveBoards);
    return {
      liveStreams,
      closingEmails: new ClosingEmails(storage, this.env, liveBoards, liveStreams),
      api: createApi(storage, this.env, (work) => this.ctx.waitUntil(work), liveBoards, liveStreams),
    };
  }

  async #resetData() {
    const { storage } = this.ctx;
    await this.ctx.blockConcurrencyWhile(async () => {
      this.#services.liveStreams.close();
      await storage.deleteAll();
      createMissingTables(storage);
      this.#services = this.#createServices();
    });
    return Response.json(await openSession(this.env.ADMIN_USERNAME, ADMINISTRATOR, this.env));
  }
}

export function createMissingTables(storage: DurableObjectStorage) {
  const { sql } = storage;
  const created = sql.exec<{ name: string; sql: string }>("SELECT name, sql FROM sqlite_master WHERE name IN ('registrations', 'calculated_results')").toArray();
  const registrations = created.find(({ name }) => name === "registrations");
  const lacksClub = registrations !== undefined && !registrations.sql.includes("club_id");
  const lacksResults = !created.some(({ name }) => name === "calculated_results");
  if (registrations && !lacksClub && !lacksResults) return;
  storage.transactionSync(() => {
    if (!registrations) sql.exec(SCHEMA);
    if (lacksClub) addClubToRegistrations(sql);
    if (lacksClub || lacksResults) sql.exec(CALCULATED_RESULTS);
  });
}

function addClubToRegistrations(sql: SqlStorage) {
  for (const { name } of sql.exec<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'trigger'").toArray()) sql.exec(`DROP TRIGGER ${name}`);
  sql.exec("DROP TABLE IF EXISTS calculated_results");
  sql.exec("ALTER TABLE registrations ADD COLUMN club_id INTEGER REFERENCES clubs (id)");
  sql.exec("UPDATE registrations SET club_id = (SELECT club_id FROM athletes WHERE athletes.id = athlete_id)");
}
