import { requireRole } from "../access";
import type { Operation } from "../api";
import { newClubName, requireFreeClubName } from "../clubs";
import { readBody, validate } from "../validation";

export const create_club: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { name } = validate(http, {}, { sent, fields: { name: newClubName } });

  const created = storage.transactionSync(() => {
    requireFreeClubName(sql, name);
    return sql.exec("INSERT INTO clubs (name) VALUES (?) RETURNING id, name", name).one();
  });
  return http.json(created, 201);
};
