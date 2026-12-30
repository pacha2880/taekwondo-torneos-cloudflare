import { requireRole } from "../access";
import type { Operation } from "../api";
import { findAthlete } from "../athletes";
import { requireVisibleCategory } from "../category_access";
import { requireEligible } from "../eligibility";
import { Problem } from "../problems";
import { INITIAL_WEIGH_IN_STATUS_IN_SQL, requireOpenRegistrations, showRegistration } from "../registrations";
import { integer, readBody, validate } from "../validation";

type SameModality = { category_id: number; discipline: string };

function requireNoOtherInSameModality(sql: SqlStorage, athleteId: number, categoryId: number) {
  const enrolled = sql
    .exec<SameModality>(
      `SELECT category_id, enrolled.discipline
      FROM registrations
      JOIN categories AS enrolled ON enrolled.id = category_id
      JOIN categories AS wanted ON wanted.tournament_id = enrolled.tournament_id AND wanted.discipline = enrolled.discipline
      WHERE athlete_id = ? AND wanted.id = ?`,
      athleteId,
      categoryId,
    )
    .toArray();
  if (enrolled.some(({ category_id }) => category_id === categoryId)) throw new Problem(409, "El atleta ya está inscrito en esta categoría");
  if (enrolled[0]) throw new Problem(409, `El atleta ya está inscrito en otra categoría de ${enrolled[0].discipline === "POOMSAE" ? "poomsae" : "combate"} de este torneo`);
}

const saveRegistration = (sql: SqlStorage, athleteId: number, categoryId: number) =>
  sql
    .exec<{ id: number }>(
      `INSERT INTO registrations (athlete_id, category_id, weigh_in_status)
      SELECT ?, categories.id, ${INITIAL_WEIGH_IN_STATUS_IN_SQL}
      FROM categories JOIN age_divisions ON age_divisions.id = age_division_id
      WHERE categories.id = ?
      RETURNING id`,
      athleteId,
      categoryId,
    )
    .one().id;

export const create_registration: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const requester = await requireRole(call, "ADMIN");
  const { athlete_id, category_id } = validate(http, {}, { sent, fields: { athlete_id: integer(1), category_id: integer(1) } });

  const created = storage.transactionSync(() => {
    const athlete = findAthlete(sql, athlete_id);
    requireOpenRegistrations(requireVisibleCategory(sql, category_id, requester));
    requireEligible(sql, athlete, category_id);
    requireNoOtherInSameModality(sql, athlete_id, category_id);
    return showRegistration(sql, saveRegistration(sql, athlete_id, category_id));
  });
  return http.json(created, 201);
};
