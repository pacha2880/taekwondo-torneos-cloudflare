import { requireRole } from "../access";
import type { Operation } from "../api";
import { requireVisibleCategory } from "../category_access";
import { isEligible, readRequirements } from "../eligibility";
import { shownOption } from "../stored_values";
import { integer, validate } from "../validation";

type StoredAthlete = { club_id: number; gender: string; birth_date: string; grade: string; weight_kg: number };
type Club = { id: number; name: string };

export const list_eligible_athletes: Operation = async (call) => {
  const requester = await requireRole(call, "ADMIN");
  const { http, storage } = call;
  const { sql } = storage;
  const { category_id } = validate(http, { category_id: integer() });
  requireVisibleCategory(sql, category_id, requester);

  const requirements = readRequirements(sql, category_id);
  const athletes = sql
    .exec<StoredAthlete>("SELECT id, name, ci, birth_date, gender, grade, weight_kg, height_cm, club_id, account_id FROM athletes ORDER BY name, id")
    .toArray()
    .filter((athlete) => isEligible(athlete, requirements));
  const clubIds = JSON.stringify(athletes.map(({ club_id }) => club_id));
  const clubs = sql.exec<Club>("SELECT id, name FROM clubs WHERE id IN (SELECT value FROM json_each(?))", clubIds).toArray();
  const clubById = new Map(clubs.map((club) => [club.id, club]));
  return http.json(athletes.map((athlete) => ({ ...athlete, gender: shownOption(athlete.gender), grade: shownOption(athlete.grade), club: clubById.get(athlete.club_id)! })));
};
