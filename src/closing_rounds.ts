import { findEmailService } from "./email_service";
import { storedTime } from "./stored_values";

const MOST_EMAILS_A_DAY = 300;
const MILLISECONDS_BETWEEN_ROUNDS = 60_000;
const MILLISECONDS_PER_DAY = 86_400_000;

const startOfDay = (time: number) => time - (time % MILLISECONDS_PER_DAY);

const firstMillisecondFrom = (stored: string) => Date.parse(`${stored.slice(0, -3).replace(" ", "T")}Z`) + (stored.endsWith("000") ? 0 : 1);

const earliest = (times: (number | null)[]) => {
  const known = times.filter((time) => time !== null);
  return known.length ? Math.min(...known) : null;
};

export function countEmailsLeftToday(sql: SqlStorage, time: number) {
  const { sent } = sql.exec<{ sent: number }>("SELECT count(*) AS sent FROM outbox_emails WHERE sent_at >= ?", storedTime(startOfDay(time), 0)).one();
  return Math.max(MOST_EMAILS_A_DAY - sent, 0);
}

const hasEmailsToSend = (sql: SqlStorage, env: Env) => findEmailService(env) !== null && sql.exec("SELECT 1 FROM outbox_emails WHERE status = 'PENDING' LIMIT 1").toArray().length > 0;

const unlessNoneLeftToday = (sql: SqlStorage, now: number, time: number) => (countEmailsLeftToday(sql, now) > 0 ? time : startOfDay(now) + MILLISECONDS_PER_DAY);

function findNextClosing(sql: SqlStorage, timeIfAlreadyDue: number, now = timeIfAlreadyDue) {
  const waiting = sql
    .exec<{ deadline: string }>("SELECT registration_deadline AS deadline FROM tournaments WHERE status <> 'DRAFT' AND closing_emails_queued_at IS NULL AND registration_deadline IS NOT NULL")
    .toArray();
  return earliest(waiting.map(({ deadline }) => firstMillisecondFrom(deadline)).map((closing) => (closing > now ? closing : timeIfAlreadyDue)));
}

const schedule = (storage: DurableObjectStorage, time: number | null) => (time === null ? storage.deleteAlarm() : storage.setAlarm(time));

export async function scheduleIfForgotten(storage: DurableObjectStorage) {
  if ((await storage.getAlarm()) !== null) return;
  const closing = findNextClosing(storage.sql, Date.now());
  if (closing !== null) await storage.setAlarm(closing);
}

export async function scheduleAfterChangingTournament(storage: DurableObjectStorage, env: Env) {
  const retry = hasEmailsToSend(storage.sql, env) ? await storage.getAlarm() : null;
  await schedule(storage, earliest([findNextClosing(storage.sql, Date.now()), retry]));
}

export async function scheduleNow(storage: DurableObjectStorage, env: Env) {
  const { sql } = storage;
  const now = Date.now();
  const sending = hasEmailsToSend(sql, env) ? unlessNoneLeftToday(sql, now, now) : null;
  await schedule(storage, earliest([findNextClosing(sql, now), sending]));
}

export async function scheduleAfterRound(storage: DurableObjectStorage, env: Env, startedAt: number) {
  const { sql } = storage;
  const aMinuteLater = startedAt + MILLISECONDS_BETWEEN_ROUNDS;
  const sending = hasEmailsToSend(sql, env) ? unlessNoneLeftToday(sql, startedAt, aMinuteLater) : null;
  const askedMeanwhile = await storage.getAlarm();
  await schedule(storage, earliest([findNextClosing(sql, aMinuteLater, startedAt), sending, askedMeanwhile]));
}

export const scheduleAfterFailedRound = (storage: DurableObjectStorage, startedAt: number) => storage.setAlarm(startedAt + MILLISECONDS_BETWEEN_ROUNDS);
