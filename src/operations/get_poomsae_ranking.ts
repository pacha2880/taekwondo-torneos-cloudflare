import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { requireVisibleCategory } from "../category_access";
import { Problem } from "../problems";
import { requireVisibleRegistrants } from "../registrants_access";
import { shownOption } from "../stored_values";
import { integer, validate } from "../validation";

type Competitor = { registration_id: number; athlete_id: number; name: string; club_name: string; score: number | null; absence: string | null };

export const get_poomsae_ranking: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { category_id } = validate(http, { category_id: integer() });
  const category = requireVisibleCategory(sql, category_id, requester);
  requireVisibleRegistrants(category, requester);
  if (category.discipline !== "POOMSAE") throw new Problem(422, "La categoría no es de poomsae");

  const competitors = sql
    .exec<Competitor>(
      `SELECT registrations.id AS registration_id, athlete_id, athletes.name, clubs.name AS club_name, score, poomsae_absence AS absence
      FROM registrations
      JOIN athletes ON athletes.id = athlete_id
      JOIN clubs ON clubs.id = registrations.club_id
      LEFT JOIN poomsae_scores ON registration_id = registrations.id
      WHERE category_id = ?
      ORDER BY score DESC NULLS LAST, absence IS NOT NULL, athletes.name, athlete_id`,
      category_id,
    )
    .toArray();
  return http.json(competitors.map((competitor, position) => ({ ...competitor, place: competitor.score === null ? null : position + 1, absence: competitor.absence && shownOption(competitor.absence) })));
};
