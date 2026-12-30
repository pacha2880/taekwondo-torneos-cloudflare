import { ROLES } from "./access";
import { shownOption, shownRoles, storedOption } from "./stored_values";
import { list, oneOf, Refusal, text } from "./validation";

type StoredTeamUser = { id: number; username: string; roles: string | null; is_active: number };

const TEAM_USERS = "SELECT id, username, (SELECT group_concat(role) FROM team_user_roles WHERE user_id = team_users.id) AS roles, is_active FROM team_users";

export const newPassword = text({ minimum: 8, maximum: 128 });

export function distinctRoles(input: unknown) {
  const roles = list(oneOf(ROLES.map(shownOption)), { canBeEmpty: false, maximum: ROLES.length })(input);
  return Array.isArray(roles) && new Set(roles).size < roles.length ? new Refusal("value_error", "Un rol no puede repetirse", { error: {} }) : roles;
}

const showTeamUser = ({ roles, is_active, ...user }: StoredTeamUser) => ({ ...user, roles: shownRoles(roles?.split(",") ?? []), is_active: is_active === 1 });

export const showTeamUsers = (sql: SqlStorage) => sql.exec<StoredTeamUser>(`${TEAM_USERS} ORDER BY id`).toArray().map(showTeamUser);

export const findTeamUser = (sql: SqlStorage, id: number) => sql.exec<StoredTeamUser>(`${TEAM_USERS} WHERE id = ?`, id).toArray().map(showTeamUser)[0];

export function addRoles(sql: SqlStorage, userId: number, roles: string[]) {
  for (const role of roles) sql.exec("INSERT INTO team_user_roles (user_id, role) VALUES (?, ?)", userId, storedOption(role));
}
