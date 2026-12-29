import { canSeeTournament, identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { showMatches } from "../match_view";
import { Problem } from "../problems";
import { shownTimeWithoutZone } from "../stored_values";
import { integer, validate } from "../validation";

export const get_bracket: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { category_id } = validate(http, { category_id: integer() });

  const tournament = sql
    .exec<{ status: string }>("SELECT tournaments.status FROM categories JOIN tournaments ON tournaments.id = tournament_id WHERE categories.id = ?", category_id)
    .toArray()[0];
  if (!tournament || !canSeeTournament(tournament.status, requester)) throw new Problem(404, "Categoría no encontrada");

  const bracket = sql
    .exec<{ id: number; generated_at: string }>("SELECT id, category_id, tournament_id, name, size, generated_at FROM brackets WHERE category_id = ?", category_id)
    .toArray()[0];
  if (!bracket) throw new Problem(404, "Esta categoría todavía no tiene una llave");

  return http.json({ ...bracket, generated_at: shownTimeWithoutZone(bracket.generated_at), matches: showMatches(sql, "bracket_id", bracket.id) });
};
