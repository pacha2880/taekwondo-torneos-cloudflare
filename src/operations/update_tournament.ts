import { requireRole } from "../access";
import type { Operation } from "../api";
import { date, momentWithZone } from "../dates";
import { Problem } from "../problems";
import { currentStatus, findTournament, isPast, newNameOrLocation, showTournament, type StoredTournament } from "../tournament";
import { integer, optionalOrNull, readBody, validate } from "../validation";

const points = optionalOrNull(integer(0, 1000));

const FIELDS = {
  points_gold: points,
  points_silver: points,
  points_bronze: points,
  points_without_fight: points,
  points_festival: points,
  matches_start_at: optionalOrNull(momentWithZone),
  match_duration_minutes: optionalOrNull(integer(1, 60)),
  correction_window_minutes: optionalOrNull(integer(1, 240)),
  name: optionalOrNull(newNameOrLocation),
  date: optionalOrNull(date),
  location: optionalOrNull(newNameOrLocation),
  registration_deadline: optionalOrNull(momentWithZone),
};

type Changes = Partial<Record<keyof typeof FIELDS, string | number | null>> & { date?: string | null; registration_deadline?: string | null };

const NAMES_THAT_CAN_BE_EMPTY = ["matches_start_at", "registration_deadline"];

const yearOf = (day: string) => day.slice(0, "AAAA".length);

const dayOf = (moment: string) => moment.slice(0, "AAAA-MM-DD".length);

const hasRegistrants = (sql: SqlStorage, tournamentId: number) =>
  sql.exec("SELECT 1 FROM categories JOIN registrations ON category_id = categories.id WHERE tournament_id = ? LIMIT 1", tournamentId).toArray().length > 0;

function requireFilled(changes: Changes) {
  const emptied = Object.entries(changes).filter(([name, value]) => value === null && !NAMES_THAT_CAN_BE_EMPTY.includes(name));
  if (emptied.length) throw new Problem(422, `Estos campos no pueden quedar vacíos: ${emptied.map(([name]) => name).join(", ")}`);
}

function requireAllowed(sql: SqlStorage, tournamentId: number, tournament: StoredTournament, changes: Changes) {
  const status = currentStatus(tournament);
  const changesAny = (...names: (keyof Changes)[]) => names.some((name) => changes[name] !== undefined);
  if (status !== "DRAFT" && changesAny("points_gold", "points_silver", "points_bronze", "points_without_fight", "points_festival"))
    throw new Problem(409, "Los puntos del ranking solo se cambian con el torneo en preparación");
  if (changes.date && yearOf(changes.date) !== yearOf(tournament.date) && hasRegistrants(sql, tournamentId))
    throw new Problem(409, "Con atletas inscritos el torneo no puede pasar a otro año: la edad de cada uno se cuenta por el año del torneo");
  if (status !== "DRAFT" && changesAny("match_duration_minutes")) throw new Problem(409, "La duración de los combates solo se cambia con el torneo en preparación");
  if (status !== "DRAFT" && changesAny("correction_window_minutes")) throw new Problem(409, "El plazo para corregir combates solo se cambia con el torneo en preparación");
  if (["IN_PROGRESS", "FINISHED"].includes(status) && changesAny("matches_start_at")) throw new Problem(409, "La hora de inicio de los combates solo se cambia antes de iniciar el torneo");
  requireAllowedDeadline(status, tournament, changes);
}

function requireAllowedDeadline(status: string, tournament: StoredTournament, { date: newDate, registration_deadline: newDeadline }: Changes) {
  const canChangeDeadline = status === "DRAFT" || status === "REGISTRATION_OPEN";
  if (newDeadline !== undefined) {
    if (!canChangeDeadline) throw new Problem(409, "La fecha límite de inscripción solo se cambia en preparación o con las inscripciones abiertas");
    if (newDeadline === null && status === "REGISTRATION_OPEN") throw new Problem(422, "Con las inscripciones abiertas la fecha límite no puede quedar vacía");
    if (newDeadline !== null && isPast(newDeadline)) throw new Problem(422, "La fecha límite de inscripción debe ser futura");
  }
  if (!canChangeDeadline || (newDate === undefined && newDeadline === undefined)) return;
  const deadline = newDeadline === undefined ? tournament.registration_deadline : newDeadline;
  if (deadline !== null && dayOf(deadline) >= (newDate ?? tournament.date)) throw new Problem(422, "La fecha límite de inscripción debe ser anterior al día del torneo (en UTC)");
}

function saveChanges(sql: SqlStorage, tournamentId: number, changes: Changes) {
  const changed = Object.entries(changes).filter(([, value]) => value !== undefined);
  if (changed.length)
    sql.exec(`UPDATE tournaments SET ${changed.map(([name]) => `${name} = ?`).join(", ")} WHERE id = ?`, ...changed.map(([, value]) => value), tournamentId);
}

export const update_tournament: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { tournament_id, ...changes } = validate(http, { tournament_id: integer() }, { sent, rejectsOthers: true, fields: FIELDS });

  const updated = storage.transactionSync(() => {
    const tournament = findTournament(sql, tournament_id);
    requireFilled(changes);
    requireAllowed(sql, tournament_id, tournament, changes);
    saveChanges(sql, tournament_id, changes);
    return findTournament(sql, tournament_id);
  });
  return http.json(showTournament(updated));
};
