import { Problem } from "./problems";
import { findRegistration } from "./registrations";
import { shownTime } from "./stored_values";
import { decimalNumber } from "./validation";

type StoredScore = { registration_id: number; score: number; recorded_by: string; recorded_at: string };
type StoredCorrection = { corrected_by: string; corrected_at: string; previous_score: number };

export const poomsaeScore = decimalNumber({ decimals: 4, minimum: 0, maximum: 10, refusal: "El puntaje tiene que ser un número finito con 4 decimales como máximo" });

export function findPoomsaeRegistration(sql: SqlStorage, registrationId: number, refusalIfNotInProgress: string) {
  const registration = findRegistration(sql, registrationId);
  if (registration.discipline !== "POOMSAE") throw new Problem(422, "La inscripción no es de poomsae");
  if (registration.status !== "IN_PROGRESS") throw new Problem(409, refusalIfNotInProgress);
  return registration;
}

export const findScore = (sql: SqlStorage, registrationId: number) =>
  sql.exec<StoredScore>("SELECT registration_id, score, recorded_by, recorded_at FROM poomsae_scores WHERE registration_id = ?", registrationId).toArray()[0];

export function requireScoreOfNobodyElse(sql: SqlStorage, { id, category_id }: { id: number; category_id: number }, score: number) {
  const tied = sql
    .exec("SELECT 1 FROM registrations JOIN poomsae_scores ON registration_id = registrations.id WHERE category_id = ? AND registration_id <> ? AND score = ?", category_id, id, score)
    .toArray();
  if (tied.length) throw new Problem(422, "Otro competidor de la categoría ya tiene ese puntaje: cargá el del desempate");
}

export const showCorrections = (sql: SqlStorage, registrationId: number) =>
  sql
    .exec<StoredCorrection>("SELECT corrected_by, corrected_at, previous_score FROM poomsae_score_corrections WHERE registration_id = ? ORDER BY corrected_at, id", registrationId)
    .toArray()
    .map((correction) => ({ ...correction, corrected_at: shownTime(correction.corrected_at) }));

export const showScore = (sql: SqlStorage, score: StoredScore) => ({ ...score, recorded_at: shownTime(score.recorded_at), corrections: showCorrections(sql, score.registration_id) });

export const saveAbsence = (sql: SqlStorage, registrationId: number, reason: string | null) => sql.exec("UPDATE registrations SET poomsae_absence = ? WHERE id = ?", reason, registrationId);
