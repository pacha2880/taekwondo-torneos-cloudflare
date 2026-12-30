import { requireRole } from "../access";
import type { Operation } from "../api";
import { findAthlete } from "../athletes";
import { requireVisibleCategory } from "../category_access";
import { requireEligible } from "../eligibility";
import { Problem } from "../problems";
import { moveRegistration } from "../registration_refit";
import { findRegistration, requireOpenRegistrations, showRegistration } from "../registrations";
import { integer, readBody, validate } from "../validation";

export const update_registration_category: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const requester = await requireRole(call, "ADMIN");
  const { registration_id, category_id } = validate(http, { registration_id: integer() }, { sent, fields: { category_id: integer(1) } });

  const updated = storage.transactionSync(() => {
    const registration = findRegistration(sql, registration_id);
    requireOpenRegistrations(registration);
    const wanted = requireVisibleCategory(sql, category_id, requester);
    if (wanted.tournament_id !== registration.tournament_id) throw new Problem(422, "La categoría es de otro torneo");
    if (category_id !== registration.category_id) {
      if (wanted.discipline !== registration.discipline) throw new Problem(422, "El cambio de categoría es dentro de la misma modalidad");
      requireEligible(sql, findAthlete(sql, registration.athlete_id), category_id);
      moveRegistration(sql, registration_id, category_id);
    }
    return showRegistration(sql, registration_id);
  });
  return http.json(updated);
};
