import { requireRole } from "../access";
import type { Operation } from "../api";
import { storedPassword } from "../passwords";
import { Problem } from "../problems";
import { addRoles, distinctRoles, findTeamUser, newPassword } from "../team";
import { readBody, text, validate } from "../validation";

const newUsername = text({ minimum: 1, maximum: 60, trimmed: true });

const FINAL_SIGMA = "ς";

const withoutUppercase = (username: string) => username.toLowerCase().replaceAll(FINAL_SIGMA, "σ");

function isUsernameTaken(sql: SqlStorage, username: string, administrator: string) {
  const teamUsers = sql.exec<{ username: string }>("SELECT username FROM team_users").toArray();
  return [administrator, ...teamUsers.map((user) => user.username)].some((existing) => withoutUppercase(existing) === withoutUppercase(username));
}

export const create_team_user: Operation = async (call) => {
  const { http, storage, env } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { username, password, roles } = validate(http, {}, { sent, fields: { username: newUsername, password: newPassword, roles: distinctRoles } });

  const created = storage.transactionSync(() => {
    if (isUsernameTaken(sql, username, env.ADMIN_USERNAME)) throw new Problem(409, "Ya existe un usuario con ese nombre");
    const { id } = sql.exec<{ id: number }>("INSERT INTO team_users (username, password_hash, is_active) VALUES (?, ?, 1) RETURNING id", username, storedPassword(password)).one();
    addRoles(sql, id, roles);
    return findTeamUser(sql, id);
  });
  return http.json(created, 201);
};
