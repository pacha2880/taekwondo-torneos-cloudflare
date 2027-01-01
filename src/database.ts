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

function createMissingTables(storage: DurableObjectStorage) {
  const { sql } = storage;
  const isCreated = (table: string) => sql.exec("SELECT 1 FROM sqlite_master WHERE name = ?", table).toArray().length > 0;
  const registrationsHaveClub = () => sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'registrations' AND sql LIKE '%club_id%'").toArray().length > 0;
  if (registrationsHaveClub() && isCreated("calculated_results")) return;
  storage.transactionSync(() => {
    if (!isCreated("tournaments")) sql.exec(SCHEMA);
    if (!registrationsHaveClub()) addClubToRegistrations(sql);
    if (!isCreated("calculated_results")) sql.exec(CALCULATED_RESULTS);
  });
}

function addClubToRegistrations(sql: SqlStorage) {
  for (const { name } of sql.exec<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'trigger'").toArray()) sql.exec(`DROP TRIGGER ${name}`);
  sql.exec("DROP TABLE IF EXISTS calculated_results");
  sql.exec("ALTER TABLE registrations ADD COLUMN club_id INTEGER REFERENCES clubs (id)");
  sql.exec("UPDATE registrations SET club_id = (SELECT club_id FROM athletes WHERE athletes.id = athlete_id)");
}
