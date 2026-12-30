import { requireRole } from "../access";
import type { Operation } from "../api";
import { fillAreaQueues } from "../area_queues";
import { categoryName } from "../category_name";
import { isDisqualifiedInSql } from "../disqualification";
import { drawFirstRound, type Entrant, type FirstRoundMatch } from "../draw";
import { IS_FESTIVAL_IN_SQL } from "../festival";
import { advanceWinner, resolveAutomaticWins } from "../match_progress";
import { Problem } from "../problems";
import { shownOption, shownTime, storedNow } from "../stored_values";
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
type StartedTournament = { status: string; registration_deadline: string; matches_start_at: string | null };

function requireWeighIn(sql: SqlStorage, tournamentId: number) {
  const tournament = sql
    .exec<{ status: string; registration_deadline: string | null }>("SELECT status, registration_deadline FROM tournaments WHERE id = ?", tournamentId)
    .toArray()[0];
  if (!tournament) throw new Problem(404, "Torneo no encontrado");
  const { status, registration_deadline } = tournament;
  if (status === "IN_PROGRESS" || status === "FINISHED") throw new Problem(409, "El torneo ya empezó");
  const isWeighIn = status === "REGISTRATION_OPEN" && registration_deadline !== null && registration_deadline <= storedNow();
  if (!isWeighIn) throw new Problem(409, "El torneo solo se inicia desde el pesaje");
}

const compareByLetterCode = (one: string, other: string) => Buffer.compare(Buffer.from(one), Buffer.from(other));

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

function matchesOfLaterRounds(firstRoundLength: number) {
  const matches: { round_number: number; slot: number }[] = [];
  for (let round_number = 2, length = firstRoundLength / 2; length >= 1; round_number++, length /= 2)
    for (let slot = 0; slot < length; slot++) matches.push({ round_number, slot });
  return matches;
}

function saveBracket(sql: SqlStorage, tournamentId: number, categoryId: number, firstRound: FirstRoundMatch[]) {
  const { id } = sql
    .exec<{ id: number }>(
      "INSERT INTO brackets (category_id, tournament_id, size, generated_at) VALUES (?, ?, ?, ?) RETURNING id",
      categoryId,
      tournamentId,
      firstRound.length * 2,
      storedNow(),
    )
    .one();
  const matches = [...firstRound.map((match, slot) => ({ round_number: 1, slot, ...match })), ...matchesOfLaterRounds(firstRound.length).map((match) => ({ ...match, status: "PENDING" }))];
  sql.exec(
    `INSERT INTO matches (bracket_id, round_number, slot, athlete_red_id, athlete_blue_id, status, winner_id)
    SELECT ?, value ->> 'round_number', value ->> 'slot', value ->> 'athlete_red_id', value ->> 'athlete_blue_id', value ->> 'status', value ->> 'winner_id'
    FROM json_each(?) ORDER BY key`,
    id,
    JSON.stringify(matches),
  );
  const linked = sql
    .exec<{ slot: number; next_match_id: number | null; winner_id: number | null }>(
      `UPDATE matches SET next_match_id = (
        SELECT next.id FROM matches AS next
        WHERE next.bracket_id = matches.bracket_id AND next.round_number = matches.round_number + 1 AND next.slot = matches.slot / 2
      )
      WHERE bracket_id = ? RETURNING slot, next_match_id, winner_id`,
      id,
    )
    .toArray();
  for (const match of linked) if (match.winner_id !== null) advanceWinner(sql, match, match.winner_id);
  resolveAutomaticWins(sql, id);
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
    if (enrolled.length >= 2) saveBracket(sql, tournamentId, categoryId, drawFirstRound(enrolled));
}

function markAsStarted(sql: SqlStorage, tournamentId: number) {
  const tournament = sql
    .exec<StartedTournament>(
      `UPDATE tournaments SET status = 'IN_PROGRESS' WHERE id = ?
      RETURNING points_gold, points_silver, points_bronze, points_without_fight, points_festival, name, date, location, id, status,
        registration_deadline, matches_start_at, match_duration_minutes, correction_window_minutes`,
      tournamentId,
    )
    .one();
  return {
    ...tournament,
    status: shownOption(tournament.status),
    registration_deadline: shownTime(tournament.registration_deadline),
    matches_start_at: tournament.matches_start_at && shownTime(tournament.matches_start_at),
  };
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
    return { ...markAsStarted(sql, tournament_id), not_weighed_in };
  });
  return http.json(started);
};
