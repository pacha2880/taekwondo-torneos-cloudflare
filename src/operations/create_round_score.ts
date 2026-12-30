import { requireRole } from "../access";
import type { Operation } from "../api";
import { findMatch, findRoundWinner, finishByPoints, hasRoundsToWin, saveRound } from "../match_progress";
import { Problem } from "../problems";
import { integer, readBody, validate } from "../validation";

const NOT_FOUGHT = ["BYE", "WALKOVER", "NO_CONTEST"];

export const create_round_score: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const { username } = await requireRole(call, "CONTROL_TABLE");
  const { match_id, round_number, red_points, blue_points } = validate(
    http,
    { match_id: integer() },
    { sent, fields: { round_number: integer(1), red_points: integer(), blue_points: integer() } },
  );

  const saved = liveBoards.saveMatch(match_id, () => {
    const match = findMatch(sql, match_id);
    if (match.tournament_status !== "IN_PROGRESS") throw new Problem(409, "Solo se pueden cargar resultados con el torneo en curso");
    if (match.status === "FINISHED") throw new Problem(409, "El combate ya está finalizado");
    if (NOT_FOUGHT.includes(match.status)) throw new Problem(409, "Este combate no se pelea (pase directo, ganado sin pelear o sin combate): no admite rounds");
    if (match.athlete_red_id === null || match.athlete_blue_id === null) throw new Problem(400, "El combate todavía no tiene ambos atletas definidos");
    const expectedRound = match.last_round_number + 1;
    if (round_number !== expectedRound) throw new Problem(409, `El round que sigue es el ${expectedRound}, no el ${round_number}; recargá el combate`);
    if (red_points === blue_points) throw new Problem(422, "Un round no puede terminar en empate");

    const { athlete_red_id, athlete_blue_id } = match;
    const round_winner_id = findRoundWinner({ athlete_red_id, athlete_blue_id }, { red_points, blue_points });
    const round = saveRound(sql, match_id, { round_number, red_points, blue_points, round_winner_id }, username);
    if (hasRoundsToWin(sql, match, round_winner_id)) finishByPoints(sql, match, round_winner_id);
    return round;
  });
  return http.json(saved, 201);
};
