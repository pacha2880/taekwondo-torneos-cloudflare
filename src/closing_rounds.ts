import { findEmailService } from "./email_service";
import { firstMillisecondFrom, storedTime } from "./stored_values";

const MOST_EMAILS_A_DAY = 300;
const MILLISECONDS_BETWEEN_ROUNDS = 60_000;
const MILLISECONDS_PER_DAY = 86_400_000;
const LATEST_ALARM_CLOUDFLARE_ACCEPTS = Date.parse("2189-01-01T00:00:00Z");

export const IS_TO_BE_CLOSED_IN_SQL = "status <> 'DRAFT' AND closing_emails_queued_at IS NULL";

const startOfDay = (time: number) => time - (time % MILLISECONDS_PER_DAY);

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
    .exec<{ deadline: string }>(`SELECT registration_deadline AS deadline FROM tournaments WHERE ${IS_TO_BE_CLOSED_IN_SQL} AND registration_deadline IS NOT NULL`)
    .toArray();
  return earliest(waiting.map(({ deadline }) => firstMillisecondFrom(deadline)).map((closing) => (closing > now ? closing : timeIfAlreadyDue)));
}

const schedule = (storage: DurableObjectStorage, time: number | null) => (time === null ? storage.deleteAlarm() : storage.setAlarm(Math.min(time, LATEST_ALARM_CLOUDFLARE_ACCEPTS)));

export async function scheduleIfForgotten(storage: DurableObjectStorage) {
  if ((await storage.getAlarm()) !== null) return;
  const closing = findNextClosing(storage.sql, Date.now());
  if (closing !== null) await schedule(storage, closing);
}

export async function scheduleAfterChangingTournament(storage: DurableObjectStorage, env: Env) {
  const now = Date.now();
  const sending = hasEmailsToSend(storage.sql, env) ? ((await storage.getAlarm()) ?? now + MILLISECONDS_BETWEEN_ROUNDS) : null;
  await schedule(storage, earliest([findNextClosing(storage.sql, now), sending]));
}

export const saveAndScheduleRound = <Result>(storage: DurableObjectStorage, env: Env, save: () => Result, scheduleRound = scheduleAfterChangingTournament) =>
  storage.transaction(async () => {
    const result = save();
    await scheduleRound(storage, env);
    return result;
  });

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
