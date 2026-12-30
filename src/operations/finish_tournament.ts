import { requireRole } from "../access";
import type { Operation } from "../api";
import { categoryName } from "../category_name";
import { Problem } from "../problems";
import { findTournament, saveTournamentStatus, showTournament } from "../tournament";
import { integer, validate } from "../validation";

const HAS_PENDING_MATCHES_IN_SQL = "EXISTS (SELECT 1 FROM matches WHERE bracket_id = brackets.id AND status = 'PENDING')";
const HAS_MISSING_SCORES_IN_SQL = `EXISTS (
  SELECT 1 FROM registrations LEFT JOIN poomsae_scores ON registration_id = registrations.id
  WHERE category_id = categories.id AND score IS NULL AND poomsae_absence IS NULL
)`;

const findCategoryNames = (sql: SqlStorage, tournamentId: number, condition: string) =>
  sql
    .exec<Parameters<typeof categoryName>[0]>(
      `SELECT discipline, grade_groups.name AS grade_group_name, age_label, gender, weight_label
      FROM categories
      LEFT JOIN brackets ON category_id = categories.id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE categories.tournament_id = ? AND ${condition}
      ORDER BY categories.id`,
      tournamentId,
    )
    .toArray()
    .map(categoryName);

const findPendingExhibitionNames = (sql: SqlStorage, tournamentId: number) =>
  sql
    .exec<{ name: string }>(`SELECT name FROM brackets WHERE category_id IS NULL AND tournament_id = ? AND ${HAS_PENDING_MATCHES_IN_SQL} ORDER BY id`, tournamentId)
    .toArray()
    .map(({ name }) => name);

function requireEverythingDecided(sql: SqlStorage, tournamentId: number) {
  const unfinished = [...findCategoryNames(sql, tournamentId, HAS_PENDING_MATCHES_IN_SQL), ...findPendingExhibitionNames(sql, tournamentId)];
  if (unfinished.length) throw new Problem(409, `Quedan combates por jugar en: ${unfinished.join(", ")}`);
  const withoutScores = findCategoryNames(sql, tournamentId, `discipline = 'POOMSAE' AND ${HAS_MISSING_SCORES_IN_SQL}`);
  if (withoutScores.length) throw new Problem(409, `Faltan puntajes de poomsae en: ${withoutScores.join(", ")}`);
}

export const finish_tournament: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { tournament_id } = validate(http, { tournament_id: integer() });

  const finished = storage.transactionSync(() => {
    if (findTournament(sql, tournament_id).status !== "IN_PROGRESS") throw new Problem(409, "Solo se puede finalizar un torneo en curso");
    requireEverythingDecided(sql, tournament_id);
    return saveTournamentStatus(sql, tournament_id, "FINISHED");
  });
  return http.json(showTournament(finished));
};
