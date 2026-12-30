import { requireRole } from "../access";
import type { Operation } from "../api";
import { showTeamUsers } from "../team";

export const list_team_users: Operation = async (call) => {
  const { http, storage } = call;
  await requireRole(call, "ADMIN");
  return http.json(showTeamUsers(storage.sql));
};
