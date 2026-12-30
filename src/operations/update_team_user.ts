import { requireRole } from "../access";
import type { Operation } from "../api";
import { storedPassword } from "../passwords";
import { Problem } from "../problems";
import { addRoles, distinctRoles, findTeamUser, newPassword } from "../team";
import { integer, readBody, unchangedIfNull, validate, yesOrNo } from "../validation";

export const update_team_user: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { user_id, password, roles, is_active } = validate(
    http,
    { user_id: integer() },
    { sent, rejectsOthers: true, fields: { password: unchangedIfNull(newPassword), roles: unchangedIfNull(distinctRoles), is_active: unchangedIfNull(yesOrNo) } },
  );

  const updated = storage.transactionSync(() => {
    if (!findTeamUser(sql, user_id)) throw new Problem(404, "Usuario no encontrado");
    if (password !== undefined) sql.exec("UPDATE team_users SET password_hash = ? WHERE id = ?", storedPassword(password), user_id);
    if (is_active !== undefined) sql.exec("UPDATE team_users SET is_active = ? WHERE id = ?", Number(is_active), user_id);
    if (roles !== undefined) {
      sql.exec("DELETE FROM team_user_roles WHERE user_id = ?", user_id);
      addRoles(sql, user_id, roles);
    }
    return findTeamUser(sql, user_id);
  });
  return http.json(updated);
};
