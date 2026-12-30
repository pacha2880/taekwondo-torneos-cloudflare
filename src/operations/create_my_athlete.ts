import { CI_TAKEN_FOR_FAMILIES, requireAccount } from "../accounts";
import type { Operation } from "../api";
import { NEW_ATHLETE_FIELDS, requireFreeCi, saveNewAthlete } from "../athletes";
import { findClub } from "../clubs";
import { Problem } from "../problems";
import { readBody, validate } from "../validation";

const MOST_ATHLETES_OF_AN_ACCOUNT = 200;

function requireRoomForAnother(sql: SqlStorage, accountId: number) {
  const { athletes } = sql.exec<{ athletes: number }>("SELECT count(*) AS athletes FROM athletes WHERE account_id = ?", accountId).one();
  if (athletes >= MOST_ATHLETES_OF_AN_ACCOUNT) throw new Problem(422, `Una cuenta puede tener hasta ${MOST_ATHLETES_OF_AN_ACCOUNT} atletas`);
}

export const create_my_athlete: Operation = async (call) => {
  const { http, storage, liveBoards } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  const { id } = await requireAccount(call);
  const athlete = validate(http, {}, { sent, fields: NEW_ATHLETE_FIELDS });

  const created = liveBoards.saveWhatIsNotShown(() => {
    findClub(sql, athlete.club_id);
    requireRoomForAnother(sql, id);
    requireFreeCi(sql, athlete.ci, null, CI_TAKEN_FOR_FAMILIES);
    return saveNewAthlete(sql, athlete, id);
  });
  return http.json(created, 201);
};
