import type { StoredAthlete } from "./athletes";
import { categoryName } from "./category_name";
import { findEligibleCategories } from "./eligibility";
import { Problem } from "./problems";
import { INITIAL_WEIGH_IN_STATUS_IN_SQL } from "./registrations";
import { currentStatus } from "./tournament";

type Enrollment = {
  registration_id: number;
  category_id: number;
  discipline: string;
  gender: string;
  age_label: string;
  weight_label: string;
  grade_group_name: string | null;
  tournament_id: number;
  tournament_name: string;
  date: string;
  status: string;
  registration_deadline: string | null;
};

const findEnrollmentsThatMustFit = (sql: SqlStorage, athleteId: number) =>
  sql
    .exec<Enrollment>(
      `SELECT registrations.id AS registration_id, category_id, discipline, gender, age_label, weight_label, grade_groups.name AS grade_group_name,
        categories.tournament_id, tournaments.name AS tournament_name, date, status, registration_deadline
      FROM registrations
      JOIN categories ON categories.id = category_id
      JOIN tournaments ON tournaments.id = categories.tournament_id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE athlete_id = ? AND status IN ('REGISTRATION_OPEN', 'WEIGH_IN', 'IN_PROGRESS')
      ORDER BY category_id`,
      athleteId,
    )
    .toArray();

function findDisplaced(sql: SqlStorage, athlete: StoredAthlete) {
  const byTournament = Map.groupBy(findEnrollmentsThatMustFit(sql, athlete.id), ({ tournament_id }) => tournament_id);
  return [...byTournament.values()]
    .flatMap((enrollments) => {
      const eligible = findEligibleCategories(sql, athlete, { id: enrollments[0]!.tournament_id, date: enrollments[0]!.date });
      return enrollments
        .filter(({ category_id }) => !eligible.some(({ id }) => id === category_id))
        .map((enrollment) => ({ ...enrollment, new_category_id: eligible.find(({ discipline }) => discipline === enrollment.discipline)?.id }));
    })
    .sort((one, other) => one.category_id - other.category_id);
}

export function moveRegistration(sql: SqlStorage, registrationId: number, categoryId: number) {
  sql.exec(
    `UPDATE registrations SET category_id = categories.id, first_weight_kg = NULL, second_weight_kg = NULL,
      weigh_in_status = ${INITIAL_WEIGH_IN_STATUS_IN_SQL}
    FROM categories JOIN age_divisions ON age_divisions.id = age_division_id
    WHERE registrations.id = ? AND categories.id = ?`,
    registrationId,
    categoryId,
  );
}

export function refitRegistrations(sql: SqlStorage, athlete: StoredAthlete, isConfirmed: boolean, statusesThatAdmitChanges: string[]) {
  const displaced = findDisplaced(sql, athlete);
  const locked = displaced.find((enrollment) => !statusesThatAdmitChanges.includes(currentStatus(enrollment)));
  if (locked) throw new Problem(409, `No se puede hacer este cambio: el atleta dejaría de encajar en su categoría del torneo «${locked.tournament_name}»`);
  if (displaced.length && !isConfirmed) {
    const places = displaced.map((enrollment) => `${categoryName(enrollment)} (${enrollment.tournament_name})`).join(", ");
    throw new Problem(
      409,
      `Este cambio retira al atleta de: ${places}. Hay que confirmar para continuar: pasa a la categoría de la misma modalidad del torneo donde encaje o, si no encaja en ninguna, se lo retira`,
    );
  }

  const moved_registrations: { registration_id: number; category_id: number }[] = [];
  const withdrawn_category_ids: number[] = [];
  for (const { registration_id, category_id, new_category_id } of displaced)
    if (new_category_id === undefined) {
      sql.exec("DELETE FROM registrations WHERE id = ?", registration_id);
      withdrawn_category_ids.push(category_id);
    } else {
      moveRegistration(sql, registration_id, new_category_id);
      moved_registrations.push({ registration_id, category_id: new_category_id });
    }
  return { moved_registrations, withdrawn_category_ids };
}
