import type { LiveMessage } from "../cases/scene";
import type { EmailAnswer, EmailSettings, SentEmail } from "./email_service";
import type { IdToken } from "./google_keys";

export type Row = SqlStorageValue[];
export type TableChanges = { saved?: Record<string, Row[]>; deleted?: Record<string, (number | Row)[]> };
export type Step = {
  operation: string;
  now: string;
  method: string;
  path: string;
  who: string | null;
  id_token?: IdToken;
  body?: string;
  content_type?: string;
  before?: TableChanges;
  changes?: TableChanges;
  response: { status: number; body: unknown };
  events?: LiveMessage[];
  settings?: EmailSettings;
  wake?: { answers: Record<string, EmailAnswer>; sends: SentEmail[] };
};
export type Game = {
  seed: number;
  tournament_id: number;
  tables: Record<string, { columns: string[]; rows: Row[] }>;
  steps: Step[];
};
