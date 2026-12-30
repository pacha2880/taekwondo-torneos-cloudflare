import { requireRole } from "../access";
import type { Operation } from "../api";
import { createCategories } from "../category_structure";
import { date } from "../dates";
import { saveInitialStructure } from "../initial_structure";
import { showTournament, type StoredTournament, TOURNAMENT_COLUMNS } from "../tournament";
import { readBody, text, validate } from "../validation";

const shortText = text({ minimum: 1, maximum: 150, trimmed: true });

export const create_tournament: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { name, date: day, location } = validate(http, {}, { sent, fields: { name: shortText, date, location: shortText } });

  const created = storage.transactionSync(() => {
    const tournament = sql
      .exec<StoredTournament & { id: number }>(`INSERT INTO tournaments (name, date, location, status) VALUES (?, ?, ?, 'DRAFT') RETURNING ${TOURNAMENT_COLUMNS}`, name, day, location)
      .one();
    sql.exec("INSERT INTO areas (tournament_id, name, color) VALUES (?1, 'Área 1', '#1E88E5'), (?1, 'Área 2', '#43A047')", tournament.id);
    saveInitialStructure(sql, tournament.id);
    createCategories(sql, tournament.id);
    return tournament;
  });
  return http.json(showTournament(created), 201);
};
