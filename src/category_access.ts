import { canSeeTournament, type Requester } from "./access";
import { Problem } from "./problems";

type CategoryWithTournament = { tournament_id: number; discipline: string; status: string; registration_deadline: string | null };

export const categoryNotFound = () => new Problem(404, "Categoría no encontrada");

export function requireVisibleCategory(sql: SqlStorage, categoryId: number, requester: Requester | null) {
  const category = sql
    .exec<CategoryWithTournament>(
      "SELECT tournament_id, discipline, status, registration_deadline FROM categories JOIN tournaments ON tournaments.id = tournament_id WHERE categories.id = ?",
      categoryId,
    )
    .toArray()[0];
  if (!category || !canSeeTournament(category.status, requester)) throw categoryNotFound();
  return category;
}
