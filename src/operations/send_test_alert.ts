import { requireRole } from "../access";
import { findAlertService, sendAlert } from "../alerts";
import type { Operation } from "../api";
import { Problem } from "../problems";

export const send_test_alert: Operation = async (call) => {
  await requireRole(call, "ADMIN");
  const service = findAlertService(call.env);
  if (!service) throw new Problem(409, "Las alertas no están configuradas en este servidor");
  const { failure } = await sendAlert(service, { nivel: "info", titulo: "Alerta de prueba" });
  if (failure) throw new Problem(502, failure);
  return call.http.body(null, 204);
};
