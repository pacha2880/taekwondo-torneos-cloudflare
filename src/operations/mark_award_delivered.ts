import { requireRole } from "../access";
import type { Operation } from "../api";
import { findRegistrationToAward, saveDelivery, showAward } from "../awards";
import { isFestival } from "../festival";
import { findScore } from "../poomsae";
import { Problem } from "../problems";
import { storedNow } from "../stored_values";
import { integer, validate } from "../validation";

export const mark_award_delivered: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const { username } = await requireRole(call, "AWARDS");
  const { registration_id } = validate(http, { registration_id: integer() });

  const delivered = liveBoards.saveWhatIsNotShown(() => {
    const registration = findRegistrationToAward(sql, registration_id);
    const award = showAward(sql, registration);
    if (award.award_delivered) return award;
    if (registration.poomsae_absence !== null) throw new Problem(409, "Está marcado ausente en poomsae: no tiene lugar");
    if (award.place_min === null && !isFestival(sql, registration.category_id)) {
      const missedMinimum = findScore(sql, registration_id) !== undefined;
      throw new Problem(409, missedMinimum ? "No llegó al puntaje mínimo: no tiene lugar" : "Todavía no tiene lugar: sigue compitiendo o quedó descalificado en el pesaje");
    }
    saveDelivery(sql, registration_id, storedNow(), username);
    return showAward(sql, registration);
  });
  return http.json(delivered);
};
