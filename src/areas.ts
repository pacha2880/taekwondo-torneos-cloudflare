import { Problem } from "./problems";
import { comparableName } from "./text_search";
import { text, textMatching } from "./validation";

export type Area = { id: number; tournament_id: number; name: string; color: string };
type AreaWithStatus = Area & { status: string };

export const areaNotFound = () => new Problem(404, "Área no encontrada");

const AREAS = "SELECT id, tournament_id, name, color FROM areas";

export const AREA_FIELDS = { name: text({ minimum: 1, maximum: 60, trimmed: true }), color: textMatching(/^#[0-9A-Fa-f]{6}$/) };

export const showAreasOfTournament = (sql: SqlStorage, tournamentId: number) => sql.exec<Area>(`${AREAS} WHERE tournament_id = ? ORDER BY id`, tournamentId).toArray();

export function findArea(sql: SqlStorage, areaId: number) {
  const area = sql
    .exec<AreaWithStatus>("SELECT areas.id, tournament_id, areas.name, color, status FROM areas JOIN tournaments ON tournaments.id = tournament_id WHERE areas.id = ?", areaId)
    .toArray()[0];
  if (!area) throw areaNotFound();
  return area;
}

export function requireFreeAreaName(sql: SqlStorage, tournamentId: number, name: string, ownId: number | null = null) {
  const others = sql.exec<{ name: string }>("SELECT name FROM areas WHERE tournament_id = ? AND id IS NOT ?", tournamentId, ownId).toArray();
  if (others.some((other) => comparableName(other.name) === comparableName(name))) throw new Problem(409, "Ya hay un área con ese nombre en el torneo");
}

export function requireAreaOfTournament(sql: SqlStorage, areaId: number, tournamentId: number | null) {
  if (!sql.exec("SELECT id FROM areas WHERE id = ? AND tournament_id = ?", areaId, tournamentId).toArray().length) throw new Problem(422, "El área no existe en este torneo");
}
