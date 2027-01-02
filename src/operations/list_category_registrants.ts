import { identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { requireVisibleCategory } from "../category_access";
import { requireVisibleRegistrants } from "../registrants_access";
import { shownOption } from "../stored_values";
import { integer, validate } from "../validation";

type Registrant = { athlete_id: number; name: string; club: string; weigh_in_status: string };

const UNDECIDED_WEIGH_INS = ["FAILED_FIRST", "SECOND_ALLOWED"];

const publicWeighInStatus = (status: string) => shownOption(UNDECIDED_WEIGH_INS.includes(status) ? "PENDING" : status);

export const list_category_registrants: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const { sql } = storage;
  const { category_id } = validate(http, { category_id: integer() });
  requireVisibleRegistrants(requireVisibleCategory(sql, category_id, requester), requester);

  const registrants = sql
    .exec<Registrant>(
      `SELECT athlete_id, athletes.name, clubs.name AS club, weigh_in_status
      FROM registrations
      JOIN athletes ON athletes.id = athlete_id
      JOIN clubs ON clubs.id = registrations.club_id
      WHERE category_id = ?
      ORDER BY athletes.name, athlete_id`,
      category_id,
    )
    .toArray();
  return http.json(registrants.map((registrant) => ({ ...registrant, weigh_in_status: publicWeighInStatus(registrant.weigh_in_status) })));
};
