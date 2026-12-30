import { Problem } from "./problems";

type Call = { phase: "PENDING" | "CALLED" | "READY"; red_inspected: number; blue_inspected: number };

export function requirePendingWithoutRounds({ status, last_round_number }: { status: string; last_round_number: number }, action: string) {
  if (status !== "PENDING") throw new Problem(409, `El combate ya terminó: no se puede ${action}`);
  if (last_round_number > 0) throw new Problem(409, `El combate ya tiene rounds cargados: no se puede ${action}`);
}

export const saveCall = (sql: SqlStorage, matchId: number, { phase, red_inspected, blue_inspected }: Call) =>
  sql.exec("UPDATE matches SET phase = ?, red_inspected = ?, blue_inspected = ? WHERE id = ?", phase, red_inspected, blue_inspected, matchId);
