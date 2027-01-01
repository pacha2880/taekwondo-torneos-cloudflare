import type { Requester } from "./access";
import type { StoredAthlete } from "./athletes";
import { requireVisibleCategory } from "./category_access";
import { competingClubInSql } from "./competing_club";
import { requireEligible } from "./eligibility";
import { Problem } from "./problems";
import { INITIAL_WEIGH_IN_STATUS_IN_SQL, requireOpenRegistrations, showRegistration } from "./registrations";
import { integer } from "./validation";

export const ENROLLMENT_FIELDS = { athlete_id: integer(1), category_id: integer(1) };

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

const saveRegistration = (sql: SqlStorage, athleteId: number, categoryId: number, accountId: number | null) =>
  sql
    .exec<{ id: number }>(
      `INSERT INTO registrations (athlete_id, category_id, weigh_in_status, registered_by_account_id, club_id)
      SELECT athletes.id, categories.id, ${INITIAL_WEIGH_IN_STATUS_IN_SQL}, ?, coalesce(${competingClubInSql("athletes.id", "categories.tournament_id")}, athletes.club_id)
      FROM categories JOIN age_divisions ON age_divisions.id = age_division_id JOIN athletes ON athletes.id = ?
      WHERE categories.id = ?
      RETURNING id`,
      accountId,
      athleteId,
      categoryId,
    )
    .one().id;

type Enrolling = { requester: Requester | null; statusesThatAdmitChanges: string[]; accountId: number | null };

export function enrollAthlete(sql: SqlStorage, athlete: StoredAthlete, categoryId: number, { requester, statusesThatAdmitChanges, accountId }: Enrolling) {
  requireOpenRegistrations(requireVisibleCategory(sql, categoryId, requester), statusesThatAdmitChanges);
  requireEligible(sql, athlete, categoryId);
  requireNoOtherInSameModality(sql, athlete.id, categoryId);
  return showRegistration(sql, saveRegistration(sql, athlete.id, categoryId, accountId));
}
