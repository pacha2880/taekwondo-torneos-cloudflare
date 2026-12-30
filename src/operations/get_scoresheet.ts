import { requireRole } from "../access";
import type { Operation } from "../api";
import { showAwards } from "../awards";
import { categoryNotFound } from "../category_access";
import { categoryName } from "../category_name";
import { showMatchesOfCategory } from "../live_boards";
import { Problem } from "../problems";
import { requireStarted } from "../published_results";
import { integer, validate } from "../validation";

type CategoryOfSheet = {
  tournament_id: number;
  tournament_name: string;
  tournament_date: string;
  tournament_location: string;
  status: string;
  area_name: string | null;
  discipline: string;
  grade_group_name: string | null;
  age_label: string;
  gender: string;
  weight_label: string;
};

function findCategoryOfSheet(sql: SqlStorage, categoryId: number) {
  const category = sql
    .exec<CategoryOfSheet>(
      `SELECT categories.tournament_id, tournaments.name AS tournament_name, date AS tournament_date, location AS tournament_location, status, areas.name AS area_name,
        discipline, grade_groups.name AS grade_group_name, age_label, gender, weight_label
      FROM categories
      JOIN tournaments ON tournaments.id = categories.tournament_id
      LEFT JOIN areas ON areas.id = area_id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE categories.id = ?`,
      categoryId,
    )
    .toArray()[0];
  if (!category) throw categoryNotFound();
  requireStarted(category.status);
  if (category.discipline === "POOMSAE") throw new Problem(422, "El acta es de combates: la de poomsae todavía no está disponible");
  return category;
}

export const get_scoresheet: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  await requireRole(call, "CONTROL_TABLE", "AWARDS");
  const { category_id } = validate(http, { category_id: integer() });
  const category = findCategoryOfSheet(sql, category_id);
  const { tournament_id, tournament_name, tournament_date, tournament_location, area_name } = category;
  return http.json({
    tournament_name,
    tournament_date,
    tournament_location,
    category_id,
    category_name: categoryName(category),
    area_name,
    matches: showMatchesOfCategory(liveBoards.find(tournament_id), category_id),
    places: showAwards(sql, "id", category_id),
  });
};
