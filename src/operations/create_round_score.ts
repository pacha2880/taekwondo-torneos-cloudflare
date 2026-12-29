import { requireRole } from "../access";
import type { Operation } from "../api";
import { finishByPoints } from "../match_progress";
import { Problem } from "../problems";
import { integer, readBody, validate } from "../validation";

type FoughtMatch = {
  id: number;
  bracket_id: number;
  status: string;
  athlete_red_id: number | null;
  athlete_blue_id: number | null;
  tournament_status: string | null;
  rounds_to_win: number;
  last_round_number: number;
};

const NOT_FOUGHT = ["BYE", "WALKOVER", "NO_CONTEST"];

export const create_round_score: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const { username } = await requireRole(call, "CONTROL_TABLE");
  const { match_id, round_number, red_points, blue_points } = validate(
    http,
    { match_id: integer() },
    { sent, fields: { round_number: integer(1), red_points: integer(), blue_points: integer() } },
  );

  const saved = storage.transactionSync(() => {
    const match = sql
      .exec<FoughtMatch>(
        `SELECT matches.id, bracket_id, matches.status, athlete_red_id, athlete_blue_id,
          tournaments.status AS tournament_status,
          coalesce(rounds_to_win, 2) AS rounds_to_win,
          (SELECT coalesce(max(round_number), 0) FROM round_scores WHERE match_id = matches.id) AS last_round_number
        FROM matches
        JOIN brackets ON brackets.id = bracket_id
        LEFT JOIN tournaments ON tournaments.id = brackets.tournament_id
        LEFT JOIN categories ON categories.id = brackets.category_id
        WHERE matches.id = ?`,
        match_id,
      )
      .toArray()[0];
    if (!match) throw new Problem(404, "Combate no encontrado");
    if (match.tournament_status !== "IN_PROGRESS") throw new Problem(409, "Solo se pueden cargar resultados con el torneo en curso");
    if (match.status === "FINISHED") throw new Problem(409, "El combate ya está finalizado");
    if (NOT_FOUGHT.includes(match.status)) throw new Problem(409, "Este combate no se pelea (pase directo, ganado sin pelear o sin combate): no admite rounds");
    if (match.athlete_red_id === null || match.athlete_blue_id === null) throw new Problem(400, "El combate todavía no tiene ambos atletas definidos");
    const expectedRound = match.last_round_number + 1;
    if (round_number !== expectedRound) throw new Problem(409, `El round que sigue es el ${expectedRound}, no el ${round_number}; recargá el combate`);
    if (red_points === blue_points) throw new Problem(422, "Un round no puede terminar en empate");

    const roundWinner = red_points > blue_points ? match.athlete_red_id : match.athlete_blue_id;
    const round = sql
      .exec(
        `INSERT INTO round_scores (match_id, round_number, red_points, blue_points, round_winner_id, recorded_by) VALUES (?, ?, ?, ?, ?, ?)
        RETURNING id, match_id, round_number, red_points, blue_points, round_winner_id`,
        match_id,
        round_number,
        red_points,
        blue_points,
        roundWinner,
        username,
      )
      .one();
    const { won } = sql.exec<{ won: number }>("SELECT count(*) AS won FROM round_scores WHERE match_id = ? AND round_winner_id = ?", match_id, roundWinner).one();
    if (won >= match.rounds_to_win) finishByPoints(sql, match, roundWinner);
    return round;
  });
  return http.json(saved, 201);
};
