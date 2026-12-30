import { requireRole } from "../access";
import type { Operation } from "../api";
import { findAthlete } from "../athletes";
import { showCategoriesWithIds } from "../category_view";
import { findEligibleCategories } from "../eligibility";
import { findTournament } from "../tournament";
import { integer, validate } from "../validation";

export const list_eligible_categories: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { athlete_id, tournament_id } = validate(http, { athlete_id: integer() }, undefined, { tournament_id: integer() });
  const athlete = findAthlete(sql, athlete_id);
  const eligible = findEligibleCategories(sql, athlete, findTournament(sql, tournament_id));
  return http.json(
    showCategoriesWithIds(
      sql,
      eligible.map(({ id }) => id),
    ),
  );
};
