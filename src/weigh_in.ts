import { Problem } from "./problems";
import { findRegistration } from "./registrations";
import { currentStatus } from "./tournament";

const SITUATIONS: Record<string, string> = {
  PENDING: "todavía no se pesó",
  FAILED_FIRST: "no entró en el primer pesaje y espera la decisión",
  SECOND_ALLOWED: "tiene habilitado el segundo pesaje",
  CLEARED: "ya está habilitado",
  DISQUALIFIED: "ya está descalificado",
  NO_SHOW: "no se presentó",
};

export const STATUSES_THAT_WEIGH = Object.keys(SITUATIONS);

export function findRegistrationAtWeighIn(sql: SqlStorage, registrationId: number, admittedStatuses: string[]) {
  const registration = findRegistration(sql, registrationId);
  const { weigh_in_status } = registration;
  if (currentStatus(registration) !== "WEIGH_IN") throw new Problem(409, "El pesaje solo se carga con el torneo en pesaje");
  if (weigh_in_status === "NOT_REQUIRED") throw new Problem(409, "Esta inscripción no necesita pesaje");
  if (!admittedStatuses.includes(weigh_in_status)) throw new Problem(409, `No se puede hacer esto: el atleta ${SITUATIONS[weigh_in_status]}`);
  return registration;
}
