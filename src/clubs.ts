import { Problem } from "./problems";
import { text } from "./validation";

type Club = { id: number; name: string };

export const newClubName = text({ minimum: 1, maximum: 120, trimmed: true });

export function findClub(sql: SqlStorage, clubId: number) {
  const club = sql.exec<Club>("SELECT id, name FROM clubs WHERE id = ?", clubId).toArray()[0];
  if (!club) throw new Problem(404, "Club no encontrado");
  return club;
}

export function requireFreeClubName(sql: SqlStorage, name: string, ownId: number | null = null) {
  if (sql.exec("SELECT id FROM clubs WHERE name = ? AND id IS NOT ?", name, ownId).toArray().length) throw new Problem(409, "Ya existe un club con ese nombre");
}
