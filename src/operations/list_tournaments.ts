import { canSeeTournament, identifyIfTokenSent } from "../access";
import type { Operation } from "../api";
import { showTournament, type StoredTournament, TOURNAMENT_COLUMNS } from "../tournament";

export const list_tournaments: Operation = async (call) => {
  const requester = await identifyIfTokenSent(call);
  const { http, storage } = call;
  const tournaments = storage.sql.exec<StoredTournament>(`SELECT ${TOURNAMENT_COLUMNS} FROM tournaments ORDER BY date DESC, id`).toArray();
  return http.json(tournaments.filter(({ status }) => canSeeTournament(status, requester)).map(showTournament));
};
