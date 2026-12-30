import { requireRole } from "../access";
import type { Operation } from "../api";
import { findMatch, findRoundWinner, replaceWinnerInNextMatch, resultByForfeit, resultByPoints, saveResult, saveRound } from "../match_progress";
import { showMatches } from "../match_view";
import { Problem } from "../problems";
import { storedMinutesAfter, storedNow, storedOption } from "../stored_values";
import { integer, list, object, oneOf, optional, optionalOrNull, readBody, validate } from "../validation";

const FIELDS = {
  round_scores: list(object({ red_points: integer(), blue_points: integer() }), { maximum: 20 }),
  win_method: optional(oneOf(["points", "withdrawal", "disqualification"]), "points"),
  winner_id: optionalOrNull(integer(1)),
};

type Round = { round_number: number; red_points: number; blue_points: number; round_winner_id: number };

function findCorrectableMatch(sql: SqlStorage, matchId: number) {
  const match = findMatch(sql, matchId);
  if (match.tournament_status !== "IN_PROGRESS") throw new Problem(409, "Solo se puede corregir un combate con el torneo en curso");
  const { status, forfeited_athlete_id, athlete_red_id, athlete_blue_id, finished_at, correction_window_minutes } = match;
  const hasLoadedResult = status === "FINISHED" || (status === "WALKOVER" && forfeited_athlete_id !== null);
  if (!hasLoadedResult || athlete_red_id === null || athlete_blue_id === null || finished_at === null)
    throw new Problem(409, "Solo se corrige un combate con un resultado cargado (no un pase directo, un ganado sin pelear automático ni uno pendiente)");
  if (storedNow() > storedMinutesAfter(finished_at, correction_window_minutes!)) throw new Problem(409, "Pasó el plazo para corregir este combate");
  return { ...match, athlete_red_id, athlete_blue_id, finished_at };
}

function findWinnerByPoints(rounds: Round[], roundsToWin: number) {
  const roundsWonUntil = ({ round_winner_id, round_number }: Round) => rounds.filter((round) => round.round_winner_id === round_winner_id && round.round_number <= round_number).length;
  const decisive = rounds.find((round) => roundsWonUntil(round) === roundsToWin);
  if (!decisive) throw new Problem(422, `Ningún lado llega a ${roundsToWin} rounds ganados`);
  if (decisive.round_number < rounds.length) throw new Problem(422, "El combate ya estaba decidido antes del último round");
  return decisive.round_winner_id;
}

function readResult(
  { athlete_red_id, athlete_blue_id, rounds_to_win }: ReturnType<typeof findCorrectableMatch>,
  { rounds, win_method, winner_id }: { rounds: Round[]; win_method: string; winner_id: number | null },
  correctedBy: string,
) {
  if (win_method === "points") {
    const winnerId = findWinnerByPoints(rounds, rounds_to_win);
    if (winner_id !== null && winner_id !== winnerId) throw new Problem(422, "El ganador enviado no es el que sale de los rounds");
    return resultByPoints(winnerId);
  }
  if (winner_id === null) throw new Problem(422, "Falta el ganador (`winner_id`)");
  const forfeitedAthleteId = winner_id === athlete_red_id ? athlete_blue_id : athlete_red_id;
  const wonByLoser = rounds.filter(({ round_winner_id }) => round_winner_id === forfeitedAthleteId).length;
  if (wonByLoser >= rounds_to_win) throw new Problem(422, "Los rounds ya le dan la victoria por puntos al otro lado");
  return resultByForfeit({ winnerId: winner_id, winMethod: storedOption(win_method), forfeitedAthleteId, recordedBy: correctedBy }, rounds.length);
}

function saveCorrection(sql: SqlStorage, matchId: number, correctedBy: string) {
  const { status, winner_id, win_method, forfeited_athlete_id, round_scores } = showMatches(sql, "id", matchId)[0]!;
  const rounds = round_scores.map(({ round_number, red_points, blue_points }) => ({ round_number, red_points, blue_points }));
  const previous = JSON.stringify({ status, winner_id, win_method, forfeited_athlete_id, round_scores: rounds });
  sql.exec("INSERT INTO match_corrections (match_id, corrected_by, corrected_at, previous) VALUES (?, ?, ?, ?)", matchId, correctedBy, storedNow(), previous);
}

export const create_match_correction: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const { username } = await requireRole(call, "ADMIN");
  const { match_id, round_scores, win_method, winner_id = null } = validate(http, { match_id: integer() }, { sent, fields: FIELDS });

  const corrected = liveBoards.saveMatch(match_id, () => {
    const match = findCorrectableMatch(sql, match_id);
    const { athlete_red_id, athlete_blue_id, next_match_id } = match;
    const tied = round_scores.findIndex(({ red_points, blue_points }) => red_points === blue_points);
    if (tied >= 0) throw new Problem(422, `El round ${tied + 1} no puede terminar en empate`);
    if (winner_id !== null && winner_id !== athlete_red_id && winner_id !== athlete_blue_id) throw new Problem(422, "El ganador no es uno de los dos lados del combate");
    const rounds = round_scores.map((points, index) => ({ ...points, round_number: index + 1, round_winner_id: findRoundWinner(match, points) }));

    const result = readResult(match, { rounds, win_method, winner_id }, username);

    const nextMatch = next_match_id === null || result.winnerId === match.winner_id ? null : findMatch(sql, next_match_id);
    if (nextMatch && (nextMatch.status !== "PENDING" || nextMatch.last_round_number > 0)) throw new Problem(409, "El combate siguiente ya se peleó: no se puede cambiar el ganador");

    saveCorrection(sql, match_id, username);
    sql.exec("DELETE FROM round_scores WHERE match_id = ?", match_id);
    for (const round of rounds) saveRound(sql, match_id, round, username);
    saveResult(sql, match_id, result, match.finished_at);
    if (nextMatch) replaceWinnerInNextMatch(sql, match, result.winnerId);
    return showMatches(sql, "id", match_id)[0];
  });
  return http.json(corrected);
};
