import { isAdministrator, type Requester } from "./access";
import { Problem } from "./problems";
import { currentStatus, type StoredTournament } from "./tournament";

const STATUSES_WITH_PUBLISHED_REGISTRANTS = ["WEIGH_IN", "IN_PROGRESS", "FINISHED"];

export function requireVisibleRegistrants(tournament: Pick<StoredTournament, "status" | "registration_deadline"> | undefined, requester: Requester | null) {
  if (isAdministrator(requester)) return;
  if (!tournament || !STATUSES_WITH_PUBLISHED_REGISTRANTS.includes(currentStatus(tournament))) throw new Problem(403, "La lista de inscritos se publica al cerrar las inscripciones");
}
