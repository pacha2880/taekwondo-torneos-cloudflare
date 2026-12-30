import { shownRoles } from "./stored_values";

type StoredTeamUser = { id: number; username: string; roles: string | null; is_active: number };

export const showTeamUsers = (sql: SqlStorage) =>
  sql
    .exec<StoredTeamUser>("SELECT id, username, (SELECT group_concat(role) FROM team_user_roles WHERE user_id = team_users.id) AS roles, is_active FROM team_users ORDER BY id")
    .toArray()
    .map(({ roles, is_active, ...user }) => ({ ...user, roles: shownRoles(roles?.split(",") ?? []), is_active: is_active === 1 }));
