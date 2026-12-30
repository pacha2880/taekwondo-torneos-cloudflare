import { requireRole } from "../access";
import type { Operation } from "../api";
import { fillAreaQueues } from "../area_queues";
import { saveBracket } from "../brackets";
import { categoryName } from "../category_name";
import { isDisqualifiedInSql } from "../disqualification";
import { drawFirstRound, type Entrant } from "../draw";
import { IS_FESTIVAL_IN_SQL } from "../festival";
import { Problem } from "../problems";
import { compareByLetterCode } from "../text_order";
import { currentStatus, findTournament, saveTournamentStatus, showTournament } from "../tournament";
import { integer, validate } from "../validation";

type Unweighed = {
  registration_id: number;
  athlete_id: number;
  name: string;
  club: string;
  category_id: number;
  discipline: string;
  grade_group_name: string | null;
  age_label: string;
  gender: string;
  weight_label: string;
};

function requireWeighIn(sql: SqlStorage, tournamentId: number) {
  const status = currentStatus(findTournament(sql, tournamentId));
  if (status === "IN_PROGRESS" || status === "FINISHED") throw new Problem(409, "El torneo ya empezó");
  if (status !== "WEIGH_IN") throw new Problem(409, "El torneo solo se inicia desde el pesaje");
}

function findNotWeighedIn(sql: SqlStorage, tournamentId: number) {
  const byAthleteName = sql
    .exec<Unweighed>(
      `SELECT registrations.id AS registration_id, athlete_id, athletes.name, clubs.name AS club, category_id,
        discipline, grade_groups.name AS grade_group_name, age_label, categories.gender, weight_label
      FROM categories
      JOIN registrations ON category_id = categories.id
      JOIN athletes ON athletes.id = athlete_id
      JOIN clubs ON clubs.id = club_id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE categories.tournament_id = ? AND weigh_in_status = 'PENDING'
      ORDER BY athletes.name, registrations.id`,
      tournamentId,
    )
    .toArray()
    .map(({ registration_id, athlete_id, name, club, category_id, ...category }) => ({ registration_id, athlete_id, name, club, category_id, category_name: categoryName(category) }));
  return byAthleteName.sort((one, other) => compareByLetterCode(one.category_name, other.category_name));
}

function closeWeighIn(sql: SqlStorage, tournamentId: number) {
  sql.exec(
    `UPDATE registrations SET weigh_in_status = iif(weigh_in_status = 'PENDING', 'NO_SHOW', 'DISQUALIFIED')
    WHERE weigh_in_status IN ('PENDING', 'FAILED_FIRST', 'SECOND_ALLOWED') AND category_id IN (SELECT id FROM categories WHERE tournament_id = ?)`,
    tournamentId,
  );
}

function drawBrackets(sql: SqlStorage, tournamentId: number) {
  const entrants = sql
    .exec<Entrant & { category_id: number }>(
      `SELECT category_id, athlete_id, club_id, ${isDisqualifiedInSql("weigh_in_status")} AS is_disqualified
      FROM categories
      JOIN age_divisions ON age_divisions.id = age_division_id
      JOIN registrations ON category_id = categories.id
      JOIN athletes ON athletes.id = athlete_id
      WHERE categories.tournament_id = ? AND discipline = 'SPARRING' AND NOT (${IS_FESTIVAL_IN_SQL})
      ORDER BY category_id`,
      tournamentId,
    )
    .toArray();
  for (const [categoryId, enrolled] of Map.groupBy(entrants, ({ category_id }) => category_id))
    if (enrolled.length >= 2) saveBracket(sql, { tournament_id: tournamentId, category_id: categoryId, name: null }, drawFirstRound(enrolled));
}

export const start_tournament: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { tournament_id } = validate(http, { tournament_id: integer() });

  const started = storage.transactionSync(() => {
    requireWeighIn(sql, tournament_id);
    const not_weighed_in = findNotWeighedIn(sql, tournament_id);
    closeWeighIn(sql, tournament_id);
    drawBrackets(sql, tournament_id);
    fillAreaQueues(sql, tournament_id);
    return { ...showTournament(saveTournamentStatus(sql, tournament_id, "IN_PROGRESS")), not_weighed_in };
  });
  return http.json(started);
};
