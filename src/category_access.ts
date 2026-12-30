import { canSeeTournament, type Requester } from "./access";
import { Problem } from "./problems";

export function requireVisibleCategory(sql: SqlStorage, categoryId: number, requester: Requester | null) {
  const tournament = sql
    .exec<{ status: string; registration_deadline: string | null }>("SELECT status, registration_deadline FROM categories JOIN tournaments ON tournaments.id = tournament_id WHERE categories.id = ?", categoryId)
    .toArray()[0];
  if (!tournament || !canSeeTournament(tournament.status, requester)) throw new Problem(404, "Categoría no encontrada");
  return tournament;
}
