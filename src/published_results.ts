import { Problem } from "./problems";
import { findVisibleTournament } from "./tournament";

const STARTED = ["IN_PROGRESS", "FINISHED"];

export function requireStarted(status: string) {
  if (!STARTED.includes(status)) throw new Problem(409, "Los resultados se conocen desde que empieza el torneo");
}

export function requirePublishedResults(sql: SqlStorage, tournamentId: number) {
  requireStarted(findVisibleTournament(sql, tournamentId, null).status);
}

export function calculateOnce(sql: SqlStorage, tournamentId: number, name: "podiums" | "ranking", calculate: () => unknown[]): unknown[] {
  const saved = sql.exec<{ body: string }>("SELECT body FROM calculated_results WHERE tournament_id = ? AND name = ?", tournamentId, name).toArray()[0];
  if (saved) return JSON.parse(saved.body);
  const calculated = calculate();
  sql.exec("INSERT INTO calculated_results (tournament_id, name, body) VALUES (?, ?, ?)", tournamentId, name, JSON.stringify(calculated));
  return calculated;
}
