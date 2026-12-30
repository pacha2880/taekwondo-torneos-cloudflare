import { canSeeTournament } from "./access";
import { Problem } from "./problems";

const NOT_STARTED = ["REGISTRATION_OPEN", "WEIGH_IN"];

export function requirePublishedResults(sql: SqlStorage, tournamentId: number) {
  const tournament = sql.exec<{ status: string }>("SELECT status FROM tournaments WHERE id = ?", tournamentId).toArray()[0];
  if (!tournament || !canSeeTournament(tournament.status, null)) throw new Problem(404, "Torneo no encontrado");
  if (NOT_STARTED.includes(tournament.status)) throw new Problem(409, "Los resultados se conocen desde que empieza el torneo");
}

export function calculateOnce(sql: SqlStorage, tournamentId: number, name: "podiums" | "ranking", calculate: () => unknown[]): unknown[] {
  const saved = sql.exec<{ body: string }>("SELECT body FROM calculated_results WHERE tournament_id = ? AND name = ?", tournamentId, name).toArray()[0];
  if (saved) return JSON.parse(saved.body);
  const calculated = calculate();
  sql.exec("INSERT INTO calculated_results (tournament_id, name, body) VALUES (?, ?, ?)", tournamentId, name, JSON.stringify(calculated));
  return calculated;
}
