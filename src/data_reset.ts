import { timingSafeEqual } from "node:crypto";

declare global {
  interface Env {
    RESET_KEY?: string;
  }
}

type ResetSettings = { TEST_DATA?: string; RESET_KEY?: string };

const RESET_PATH = "/reset-data";

function isSameText(sent: string, expected: string) {
  const [one, other] = [Buffer.from(sent), Buffer.from(expected)];
  return one.length === other.length && timingSafeEqual(one, other);
}

export const canResetData = (request: Request, { TEST_DATA, RESET_KEY }: ResetSettings) =>
  new URL(request.url).pathname === RESET_PATH && TEST_DATA === "yes" && Boolean(RESET_KEY) && isSameText(request.headers.get("Authorization") ?? "", `Bearer ${RESET_KEY}`);

export function countStoredRows(sql: SqlStorage) {
  const tables = sql.exec<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_cf%' ESCAPE '\\' AND name NOT LIKE 'sqlite%' ORDER BY name").toArray();
  return Object.fromEntries(tables.map(({ name }) => [name, sql.exec<{ rows: number }>(`SELECT count(*) AS rows FROM ${name}`).one().rows]));
}
