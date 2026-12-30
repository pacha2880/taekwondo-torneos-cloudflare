import { Problem } from "./problems";

export function findClub(sql: SqlStorage, clubId: number) {
  const club = sql.exec<{ id: number; name: string }>("SELECT id, name FROM clubs WHERE id = ?", clubId).toArray()[0];
  if (!club) throw new Problem(404, "Club no encontrado");
  return club;
}
