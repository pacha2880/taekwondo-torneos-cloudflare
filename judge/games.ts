import type { LiveMessage } from "../cases/scene";

export type Row = SqlStorageValue[];
export type TableChanges = { saved?: Record<string, Row[]>; deleted?: Record<string, (number | Row)[]> };
export type Step = {
  operation: string;
  now: string;
  method: string;
  path: string;
  who: string | null;
  body?: string;
  content_type?: string;
  before?: TableChanges;
  changes?: TableChanges;
  response: { status: number; body: unknown };
  events?: LiveMessage[];
};
export type Game = {
  seed: number;
  tournament_id: number;
  tables: Record<string, { columns: string[]; rows: Row[] }>;
  steps: Step[];
};
