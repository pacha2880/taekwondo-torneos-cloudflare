import { requireRole } from "../access";
import type { Operation } from "../api";
import { findMatch, finishByForfeit } from "../match_progress";
import { showMatches } from "../match_view";
import { Problem } from "../problems";
import { storedOption } from "../stored_values";
import { integer, oneOf, optional, readBody, Refusal, validate } from "../validation";

const winMethod = oneOf(["points", "withdrawal", "disqualification"]);

const forfeitMethod = (input: unknown) => {
  const method = winMethod(input);
  return method === "points" ? new Refusal("value_error", "Un retiro o una descalificación no es una victoria por puntos", { error: {} }) : method;
};

export const forfeit_match: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const { username } = await requireRole(call, "CONTROL_TABLE");
  const { match_id, athlete_id, win_method } = validate(
    http,
    { match_id: integer() },
    { sent, fields: { athlete_id: integer(1), win_method: optional(forfeitMethod, "withdrawal") } },
  );

  const finished = liveBoards.saveMatch(match_id, () => {
    const match = findMatch(sql, match_id);
    if (match.tournament_status !== "IN_PROGRESS") throw new Problem(409, "Solo se puede registrar un retiro con el torneo en curso");
    if (match.status !== "PENDING") throw new Problem(409, "Solo se puede registrar el retiro en un combate pendiente");
    const { athlete_red_id, athlete_blue_id } = match;
    if (athlete_red_id === null || athlete_blue_id === null) throw new Problem(409, "El combate todavía no tiene ambos atletas definidos");
    if (athlete_id !== athlete_red_id && athlete_id !== athlete_blue_id) throw new Problem(422, "El atleta no es uno de los dos lados del combate");

    finishByForfeit(sql, match, {
      winnerId: athlete_id === athlete_red_id ? athlete_blue_id : athlete_red_id,
      winMethod: storedOption(win_method),
      forfeitedAthleteId: athlete_id,
      recordedBy: username,
    });
    return showMatches(sql, "id", match_id)[0];
  });
  return http.json(finished);
};
