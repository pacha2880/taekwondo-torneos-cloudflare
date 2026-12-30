import { requireRole } from "../access";
import type { Operation } from "../api";
import { findClub, newClubName, requireFreeClubName } from "../clubs";
import { integer, readBody, unchangedIfNull, validate } from "../validation";

export const update_club: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { club_id, name } = validate(http, { club_id: integer() }, { sent, fields: { name: unchangedIfNull(newClubName) } });

  const updated = storage.transactionSync(() => {
    const club = findClub(sql, club_id);
    if (name === undefined) return club;
    requireFreeClubName(sql, name, club_id);
    sql.exec("UPDATE clubs SET name = ? WHERE id = ?", name, club_id);
    return { ...club, name };
  });
  return http.json(updated);
};
