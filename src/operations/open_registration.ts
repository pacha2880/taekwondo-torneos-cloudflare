import { requireRole } from "../access";
import type { Operation } from "../api";
import { saveAndScheduleRound } from "../closing_rounds";
import { Problem } from "../problems";
import { findTournament, isPast, saveTournamentStatus, showTournament } from "../tournament";
import { integer, validate } from "../validation";

export const open_registration: Operation = async (call) => {
  const { http, storage, env } = call;
  const { sql } = storage;
  await requireRole(call, "ADMIN");
  const { tournament_id } = validate(http, { tournament_id: integer() });

  const opened = await saveAndScheduleRound(storage, env, () => {
    const { status, registration_deadline } = findTournament(sql, tournament_id);
    if (status !== "DRAFT") throw new Problem(409, "Solo se pueden abrir las inscripciones de un torneo en preparación");
    if (registration_deadline === null || isPast(registration_deadline)) throw new Problem(409, "Primero hay que fijar una fecha límite de inscripción futura");
    return saveTournamentStatus(sql, tournament_id, "REGISTRATION_OPEN");
  });
  return http.json(showTournament(opened));
};
