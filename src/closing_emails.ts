import { type Alert, alertIfConfigured } from "./alerts";
import { countEmailsLeftToday, scheduleAfterFailedRound, scheduleAfterRound } from "./closing_rounds";
import { type ClosingTournament, type Enrolled, type Family, writeToFamily, writeToOrganizer } from "./closing_texts";
import { findEmailService, sendEmail } from "./email_service";
import type { LiveBoards } from "./live_boards";
import type { LiveStreams } from "./live_streams";
import { storedTime } from "./stored_values";

declare global {
  interface Env {
    ORGANIZER_EMAIL?: string;
  }
}

type PendingEmail = { id: number; to_email: string; subject: string; body: string; attempts: number; last_error: string | null };
type Outcome = { status: "PENDING" | "SENT" | "HELD" | "FAILED"; attempts: number; last_error: string | null; sent_at: string | null };
type Warn = (title: string, kind: string) => void;

const MOST_EMAILS_A_ROUND = 40;
const MOST_ATTEMPTS = 5;
const SOURCE = "closing_emails";

export class ClosingEmails {
  constructor(
    readonly storage: DurableObjectStorage,
    readonly env: Env,
    readonly liveBoards: LiveBoards,
    readonly liveStreams: LiveStreams,
  ) {}

  async runRound() {
    const startedAt = Date.now();
    const alerts = new Map<string, Alert>();
    const warn: Warn = (titulo, kind) => alerts.set(kind, { nivel: "error", titulo, detalle: SOURCE, clave: `${kind}@${SOURCE}` });
    const report = (error: Error) => {
      console.error(error);
      warn(`Error en los correos de cierre: ${error.name}`, error.name);
    };
    try {
      this.#queueOfClosedTournaments(storedTime(startedAt, 0), report);
      await this.#sendPending(startedAt, warn);
      await scheduleAfterRound(this.storage, this.env, startedAt);
    } catch (error) {
      report(error as Error);
      await scheduleAfterFailedRound(this.storage, startedAt);
    }
    this.liveStreams.announceChangesOrClose(report);
    for (const alert of alerts.values()) await alertIfConfigured(this.env, alert);
  }

  #queueOfClosedTournaments(now: string, report: (error: Error) => void) {
    const { sql } = this.storage;
    const closed = sql
      .exec<ClosingTournament>("SELECT id, name, date, location FROM tournaments WHERE status <> 'DRAFT' AND registration_deadline <= ? AND closing_emails_queued_at IS NULL ORDER BY id", now)
      .toArray();
    for (const tournament of closed)
      try {
        this.liveBoards.saveWhatIsNotShown(() => {
          this.#queueEmailsOf(tournament, now);
          sql.exec("UPDATE tournaments SET closing_emails_queued_at = ? WHERE id = ?", now, tournament.id);
        });
      } catch (error) {
        report(error as Error);
      }
  }

  #queueEmailsOf(tournament: ClosingTournament, now: string) {
    const { ORGANIZER_EMAIL } = this.env;
    const families = findFamilies(this.storage.sql, tournament.id);
    const status = findEmailService(this.env) ? "PENDING" : "HELD";
    const queue = (accountId: number | null, address: string, { subject, body }: { subject: string; body: string }) =>
      this.storage.sql.exec(
        "INSERT INTO outbox_emails (tournament_id, account_id, to_email, subject, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        tournament.id,
        accountId,
        address,
        subject,
        body,
        status,
        now,
      );
    for (const family of families) if (family.is_active === 1) queue(family.id, family.email, writeToFamily(tournament, family));
    if (families.length && ORGANIZER_EMAIL) queue(null, ORGANIZER_EMAIL, writeToOrganizer(tournament, families));
  }

  async #sendPending(startedAt: number, warn: Warn) {
    const { sql } = this.storage;
    const service = findEmailService(this.env);
    if (!service) return;
    const pending = sql
      .exec<PendingEmail>("SELECT id, to_email, subject, body, attempts, last_error FROM outbox_emails WHERE status = 'PENDING' ORDER BY id LIMIT ?", Math.min(MOST_EMAILS_A_ROUND, countEmailsLeftToday(sql, startedAt)))
      .toArray();
    for (const email of pending) {
      const failure = await sendEmail(service, email);
      if (!failure) {
        this.#note(email.id, { status: "SENT", attempts: email.attempts, last_error: email.last_error, sent_at: storedTime(startedAt, 0) });
        continue;
      }
      const { reason, message, isKeyRejected, isUnavailable } = failure;
      console.error(`No salió el correo de cierre ${email.id}: ${reason}`);
      const last_error = message === null ? reason : `${reason}: ${message}`;
      const attempts = isKeyRejected ? email.attempts : email.attempts + 1;
      const isExhausted = attempts >= MOST_ATTEMPTS;
      this.#note(email.id, { status: isKeyRejected ? "HELD" : isExhausted ? "FAILED" : "PENDING", attempts, last_error, sent_at: null });
      if (isKeyRejected) warn("Brevo rechazó la clave: un correo de cierre quedó retenido", "clave rechazada");
      else if (isExhausted) warn("Un correo de cierre agotó sus intentos: un administrador puede reintentarlo", "intentos agotados");
      if (isKeyRejected || isUnavailable) return;
    }
  }

  #note = (id: number, { status, attempts, last_error, sent_at }: Outcome) =>
    this.liveBoards.saveWhatIsNotShown(() => this.storage.sql.exec("UPDATE outbox_emails SET status = ?, attempts = ?, last_error = ?, sent_at = ? WHERE id = ?", status, attempts, last_error, sent_at, id));
}

function findFamilies(sql: SqlStorage, tournamentId: number): Family[] {
  const enrolled = sql
    .exec<Enrolled & Omit<Family, "enrolled">>(
      `SELECT accounts.id, email, accounts.name, is_active, athletes.name AS athlete_name, discipline, grade_groups.name AS grade_group_name, age_label, categories.gender, weight_label
      FROM categories
      JOIN registrations ON category_id = categories.id
      JOIN athletes ON athletes.id = athlete_id
      JOIN accounts ON accounts.id = account_id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE categories.tournament_id = ?
      ORDER BY accounts.id, athletes.name, registrations.id`,
      tournamentId,
    )
    .toArray();
  return [...Map.groupBy(enrolled, ({ id }) => id).values()].map((ofOneAccount) => {
    const { id, email, name, is_active } = ofOneAccount[0]!;
    return { id, email, name, is_active, enrolled: ofOneAccount };
  });
}
