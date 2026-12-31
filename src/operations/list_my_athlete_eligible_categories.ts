import { findAthleteOfAccount, requireAccount } from "../accounts";
import type { Operation } from "../api";
import { showCategoriesWithIds } from "../category_view";
import { findEligibleCategories } from "../eligibility";
import { findVisibleTournament } from "../tournament";
import { integer, validate } from "../validation";

export const list_my_athlete_eligible_categories: Operation = async (call) => {
  const { id } = await requireAccount(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { athlete_id, tournament_id } = validate(http, { athlete_id: integer() }, undefined, { tournament_id: integer() });
  const athlete = findAthleteOfAccount(sql, athlete_id, id);
  const eligible = findEligibleCategories(sql, athlete, findVisibleTournament(sql, tournament_id, null));
  return http.json(
    showCategoriesWithIds(
      sql,
      eligible.map((category) => category.id),
    ),
  );
};
