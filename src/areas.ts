import { Problem } from "./problems";
import { text, textMatching } from "./validation";

type Area = { id: number; tournament_id: number; name: string; color: string };

const AREAS = "SELECT id, tournament_id, name, color FROM areas";

export const AREA_FIELDS = { name: text({ minimum: 1, maximum: 60, trimmed: true }), color: textMatching(/^#[0-9A-Fa-f]{6}$/) };

export const showAreasOfTournament = (sql: SqlStorage, tournamentId: number) => sql.exec<Area>(`${AREAS} WHERE tournament_id = ? ORDER BY id`, tournamentId).toArray();

export function requireFreeAreaName(sql: SqlStorage, tournamentId: number, name: string) {
  if (sql.exec("SELECT id FROM areas WHERE tournament_id = ? AND name = ?", tournamentId, name).toArray().length) throw new Problem(409, "Ya hay un área con ese nombre en el torneo");
}
