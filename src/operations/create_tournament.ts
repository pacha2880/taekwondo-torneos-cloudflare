import { requireRole } from "../access";
import type { Operation } from "../api";
import { adjustCategories } from "../category_structure";
import { date } from "../dates";
import { saveInitialStructure } from "../initial_structure";
import { newNameOrLocation, showTournament, type StoredTournament, TOURNAMENT_COLUMNS } from "../tournament";
import { readBody, validate } from "../validation";

export const create_tournament: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { name, date: day, location } = validate(http, {}, { sent, fields: { name: newNameOrLocation, date, location: newNameOrLocation } });

  const created = storage.transactionSync(() => {
    const tournament = sql
      .exec<StoredTournament & { id: number }>(`INSERT INTO tournaments (name, date, location, status) VALUES (?, ?, ?, 'DRAFT') RETURNING ${TOURNAMENT_COLUMNS}`, name, day, location)
      .one();
    sql.exec("INSERT INTO areas (tournament_id, name, color) VALUES (?1, 'Área 1', '#1E88E5'), (?1, 'Área 2', '#43A047')", tournament.id);
    saveInitialStructure(sql, tournament.id);
    adjustCategories(sql, tournament.id);
    return tournament;
  });
  return http.json(showTournament(created), 201);
};
