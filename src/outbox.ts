import { shownOption, shownTime } from "./stored_values";

type StoredEmail = {
  id: number;
  tournament_id: number;
  account_id: number | null;
  to_email: string;
  subject: string;
  body: string;
  status: string;
  attempts: number;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
};

export const showOutbox = (sql: SqlStorage, tournamentId: number) =>
  sql
    .exec<StoredEmail>(
      `SELECT id, tournament_id, account_id, to_email, subject, body, status, attempts, last_error, created_at, sent_at
      FROM outbox_emails WHERE tournament_id = ? ORDER BY id`,
      tournamentId,
    )
    .toArray()
    .map((email) => ({ ...email, status: shownOption(email.status), created_at: shownTime(email.created_at), sent_at: email.sent_at && shownTime(email.sent_at) }));
